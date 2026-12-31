import { describe, expect, it } from "vitest";
import type { Find } from "@/lib/shops/schema";
import { depthAt, planDig, yearAt } from "./layout";
import { type DigState, fromSaved, initialState, reduce, toSaved } from "./machine";
import { createRub } from "./rub";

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
  planDig({ openedOn, finds, hiddenFindCount: 0 }, "2026-12-30");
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
  it("파는 시간은 40초 이내", () => {
    for (const p of [plan([]), plan(four), plan([find("1950-01-01", "1990-01-01")])]) {
      expect(p.bottom / p.speed).toBeLessThanOrEqual(40);
    }
  });
  it("빈 기간과 날짜 깊이", () => {
    const p = plan([four[0]!]);
    expect(p.stops[0]!.emptyYears).toBe(16);
    expect(depthAt(p, "2023-10-27")).toBeGreaterThan(0);
    expect(depthAt(p, "1950-01-01")).toBeNull();
  });
});

describe("파기 상태", () => {
  const steps = ["pull", "clean", "flip", "hang"] as const;
  it.each([0, 1, 4])("옛 가게 %i곳을 끝까지", (count) => {
    const p = plan(four.slice(0, count));
    let state: DigState = initialState;
    for (let i = 0; i < count; i++) {
      state = reduce(state, { type: "dig", by: 1000 }, p);
      expect(state).toEqual({ phase: "stuck", depth: p.stops[i]!.depth, hung: i });
      expect(reduce(state, { type: "dig", by: 1 }, p)).toBe(state);
      for (const type of steps) state = reduce(state, { type }, p);
      expect(state).toMatchObject({ phase: "hung", hung: i + 1 });
    }
    state = reduce(state, { type: "dig", by: 0.1 }, p);
    expect(state.phase).toBe("digging");
    state = reduce(state, { type: "dig", by: 1000 }, p);
    expect(state).toEqual({ phase: "bottom", depth: p.bottom, hung: count });
    expect(reduce(state, { type: "reset" }, p)).toEqual(initialState);
  });
  it("순서를 건너뛸 수 없음", () => {
    const p = plan(four);
    for (const type of steps) expect(reduce(initialState, { type }, p)).toBe(initialState);
  });
});

describe("이어 하기", () => {
  const p = plan(four);
  const ids = p.stops.map((s) => s.find.permitId);
  const roundTrip = (state: DigState, next = ids) => fromSaved(JSON.stringify(toSaved(state, ids)), next, p);
  it("건 간판부터 이어짐", () => {
    const hung: DigState = { phase: "hung", depth: p.stops[1]!.depth, hung: 2 };
    expect(roundTrip(hung)).toEqual(hung);
    const done: DigState = { phase: "bottom", depth: p.bottom, hung: 4 };
    expect(roundTrip(done)).toEqual(done);
  });
  it("데이터가 바뀌거나 저장값이 깨지면 안전하게 시작", () => {
    const done: DigState = { phase: "bottom", depth: p.bottom, hung: 4 };
    expect(roundTrip(done, ["new", ...ids])).toEqual(initialState);
    for (const raw of [null, "{", "3", '{"hung":1}']) expect(fromSaved(raw, ids, p)).toEqual(initialState);
  });
});

it("문지르기", () => {
  const rub = createRub();
  expect(rub.at(0.5, 0.5)).toBe(false);
  let done = false;
  for (let u = 0; u <= 1; u += 0.05) done = rub.at(u, 0.3) || rub.at(u, 0.7);
  expect(done).toBe(true);
  expect(rub.progress).toBe(1);
});
