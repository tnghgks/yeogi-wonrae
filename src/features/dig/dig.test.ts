import { describe, expect, it, vi } from "vitest";
import { seeded } from "@/lib/random";
import { getRegion } from "@/lib/shops/data";
import type { Find } from "@/lib/shops/schema";
import { planDig, yearAt } from "./layout";
import { activeIndex, type DigState, fromSaved, initialState, reduce, toSaved } from "./machine";
import { AGES, placeRelics } from "./relics";
import { careerOf, placeOf } from "./caption";
import { createRub } from "./rub";
import { createDigStore } from "./store";
import { summaryOf, verdictLines, verdictOf } from "./verdict";

const find = (openedOn: string, closedOn: string): Find => ({
  permitId: `${openedOn}/${closedOn}`,
  name: "가게",
  openedOn,
  closedOn,
  kind: null,
  area: null,
  floor: null,
  relation: "before",
});
const plan = (finds: Find[], openedOn = "2023-10-27") =>
  planDig({ openedOn, finds }, "2026-12-30");
const four = [
  find("1979-03-07", "2007-09-07"),
  find("2008-01-01", "2010-01-01"),
  find("2010-02-01", "2010-12-01"),
  find("2011-01-01", "2023-10-01"),
];

describe("깊이", () => {
  it("위에서 아래로 갈수록 과거, 최소 간격 유지, 표시 연도는 실제 값", () => {
    const p = plan(four);
    expect(p.stops.map((s) => yearAt(p, s.depth))).toEqual([2023, 2010, 2010, 2007]);
    const depths = [...p.stops.map((s) => s.depth), p.bottom];
    depths.slice(1).forEach((d, i) => expect(d - depths[i]!).toBeGreaterThan(2));
    expect(yearAt(p, 0)).toBe(2026);
    expect(yearAt(p, p.bottom)).toBe(1979);
  });
  it("첫 간판은 건물에서 떨어진 깊이", () => {
    expect(plan([find("2020-01-01", "2026-12-01")], "2026-12-20").stops[0]!.depth).toBeGreaterThan(4);
  });
  it("파는 시간은 40초 이내", () => {
    for (const p of [plan([]), plan(four), plan([find("1950-01-01", "1990-01-01")])]) {
      expect(p.bottom / p.speed).toBeLessThanOrEqual(40);
    }
  });
});

describe("간판이 없는 가게", () => {
  it("한 번 누르면 손을 떼도 3~5초 안에 바닥까지", () => {
    const run = (finds: Find[], openedOn: string) => {
      let now = 0;
      let next: FrameRequestCallback | null = null;
      vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => ((next = f), 1));
      vi.stubGlobal("cancelAnimationFrame", () => (next = null));
      vi.spyOn(performance, "now").mockImplementation(() => now);
      const store = createDigStore(plan(finds, openedOn), "k");
      store.press();
      store.release();
      while (next && now < 60_000) {
        const frame: FrameRequestCallback = next;
        next = null;
        frame((now += 16));
      }
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
      return { phase: store.get().phase, seconds: now / 1000 };
    };
    for (const openedOn of ["1976-01-01", "2005-01-01", "2026-12-01"]) {
      const { phase, seconds } = run([], openedOn);
      expect(phase).toBe("bottom");
      expect(seconds).toBeGreaterThan(3);
      expect(seconds).toBeLessThan(5);
    }
    // 간판이 있으면 손을 떼는 순간 멈춤
    expect(run(four, "2023-10-27")).toEqual({ phase: "street", seconds: 0 });
  });
});

describe("파기 상태", () => {
  it.each([0, 1, 4])("옛 가게 %i곳을 끝까지", (count) => {
    const p = plan(four.slice(0, count));
    let state: DigState = initialState;
    for (let i = 0; i < count; i++) {
      state = reduce(state, { type: "dig", by: 1000 }, p);
      expect(state).toEqual({ phase: "found", depth: p.stops[i]!.depth, hung: i });
      expect(reduce(state, { type: "dig", by: 1 }, p)).toBe(state);
      expect(activeIndex(state)).toBe(i);
      state = reduce(state, { type: "clean" }, p);
      expect(state).toMatchObject({ phase: "clean", hung: i + 1 });
      expect(activeIndex(state)).toBe(i);
    }
    state = reduce(state, { type: "dig", by: 0.1 }, p);
    expect(state.phase).toBe("digging");
    state = reduce(state, { type: "dig", by: 1000 }, p);
    expect(state).toEqual({ phase: "bottom", depth: p.bottom, hung: count });
    expect(reduce(state, { type: "reset" }, p)).toEqual(initialState);
  });
  it("찾기 전에는 닦을 수 없음", () => {
    expect(reduce(initialState, { type: "clean" }, plan(four))).toBe(initialState);
  });
});

describe("이어 하기", () => {
  const p = plan(four);
  const ids = p.stops.map((s) => s.find.permitId);
  const roundTrip = (state: DigState, next = ids) => fromSaved(JSON.stringify(toSaved(state, ids)), next, p);
  it("닦은 간판부터 이어짐", () => {
    const cleaned: DigState = { phase: "clean", depth: p.stops[1]!.depth, hung: 2 };
    expect(roundTrip(cleaned)).toEqual(cleaned);
    const done: DigState = { phase: "bottom", depth: p.bottom, hung: 4 };
    expect(roundTrip(done)).toEqual(done);
  });
  it("데이터가 바뀌거나 저장값이 깨지면 안전하게 시작", () => {
    const done: DigState = { phase: "bottom", depth: p.bottom, hung: 4 };
    expect(roundTrip(done, ["new", ...ids])).toEqual(initialState);
    for (const raw of [null, "{", "3", '{"hung":1}']) expect(fromSaved(raw, ids, p)).toEqual(initialState);
  });
});

it.each([
  { w: 2.3, h: 0.4 },
  { w: 0.5, h: 1.6 },
  { w: 1.3, h: 1.3 },
])("문지르기: 가로 $w, 세로 $h", (size) => {
  const rub = createRub(size);
  expect(rub(0.5, 0.5)).toBe(false);
  let done = false;
  for (let u = 0; u <= 1; u += 0.05) for (let v = 0.1; v < 1; v += 0.2) done = rub(u, v);
  expect(done).toBe(true);
});

describe("땅속 물건", () => {
  const plans = getRegion("seoul-seongdong")!.shops.map((s) => planDig(s, s.permitsAsOf));
  it("물건의 시대와 그 깊이의 연도가 일치", () => {
    for (const p of plans) {
      for (const { kind, depth } of placeRelics(p, seeded("a"))) {
        const year = yearAt(p, depth);
        expect(AGES.find((a) => a.from <= year)!.kinds).toContain(kind);
        expect(depth).toBeLessThan(p.bottom);
      }
    }
  });
  it("같은 물건이 연달아 나오지 않고 간판 뒤에 가려지지 않음", () => {
    for (const p of plans) {
      const relics = placeRelics(p, seeded("b"));
      relics.slice(1).forEach((r, i) => {
        expect(r.kind).not.toBe(relics[i]!.kind);
        expect(r.depth - relics[i]!.depth).toBeGreaterThan(1.6);
      });
      for (const r of relics.filter((r) => r.spot === "back")) {
        expect(p.stops.some((s) => r.depth > s.depth - 1.8 && r.depth < s.depth + 0.2)).toBe(false);
      }
    }
  });
});

describe("결과 멘트", () => {
  const { shops } = getRegion("seoul-seongdong")!;
  it("가게마다 다양하게, 같은 가게는 늘 같은 멘트", () => {
    const lines = shops.map(verdictOf);
    expect(new Set(lines).size).toBeGreaterThan(35);
    expect(shops.map(verdictOf)).toEqual(lines);
  });
  it("폐업을 놀리거나 이유를 짐작하는 말 없음", () => {
    for (const line of shops.flatMap(verdictLines)) {
      expect(line).not.toMatch(/망한|망했|폐업|실패|못 버|장사가|맛없/);
      expect(line.length).toBeLessThanOrEqual(32);
    }
  });
  it("간판 수와 기록에 맞는 멘트와 요약", () => {
    expect(verdictLines({ finds: [] }).some((l) => /두 개|세 개|1980/.test(l))).toBe(false);
    expect(verdictLines({ finds: four })).toContain("삽이 타임머신이었네요. 1970년대에 도착했어요");
    const neighbor = { ...four[0]!, relation: "neighbor" as const };
    expect(verdictLines({ finds: [neighbor] })).not.toContain("이 자리의 전생을 찾았어요");
    expect(summaryOf({ finds: four })).toBe("옛 간판 4개, 1979~2023");
    expect(summaryOf({ finds: [four[0]!] })).toBe("가게, 1979~2007");
  });
});

describe("찾은 간판의 가게 정보", () => {
  const find = { openedOn: "2002-10-29", closedOn: "2006-08-18", kind: "한식", floor: "1층", area: 43, relation: "neighbor" as const };
  it("업종과 영업 기간, 위치와 면적", () => {
    expect(careerOf(find)).toBe("한식으로 3년 9개월 영업했어요");
    expect(careerOf({ ...find, kind: "까페" })).toBe("카페로 3년 9개월 영업했어요");
    expect(placeOf(find)).toBe("같은 건물 1층에 있던 약 13평 가게");
    expect(placeOf({ ...find, relation: "before", floor: null })).toBe("이 주소에 먼저 있던 약 13평 가게");
  });
  it("모르는 값은 채우지 않고 생략", () => {
    for (const kind of [null, "기타", "뷔페식"]) expect(careerOf({ ...find, kind })).toBe("3년 9개월 동안 영업했어요");
    for (const area of [null, 1]) expect(placeOf({ ...find, area })).toBe("같은 건물 1층에 있던 가게");
  });
  it("공개된 옛 가게 모두 어색한 표기 없음", () => {
    for (const f of getRegion("seoul-seongdong")!.shops.flatMap((s) => s.finds)) {
      expect(`${careerOf(f)} ${placeOf(f)}`).not.toMatch(/[/()]|null|undefined|기타| 0/);
    }
  });
});
