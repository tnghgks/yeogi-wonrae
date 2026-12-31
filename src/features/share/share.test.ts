import { describe, expect, it } from "vitest";
import { digKey, foundIn, initialState, toSaved } from "../dig/machine";
import { collect } from "../museum/collect";
import { featured, getRegion, nextShops } from "@/lib/shops/data";
import { shareLine } from "./line";

const { shops } = getRegion("seoul-seongdong")!;
const find = { ...featured.finds[0]!, name: "옛집", openedOn: "2007-01-02", closedOn: "2007-09-07" };

describe("한 줄 공유", () => {
  it("먼저 있던 가게", () => {
    expect(shareLine(featured)).toBe("같은 주소에 1979~2007년엔 솥뚜껑오겹살, 지금은 능동미나리 성수점.");
  });
  it("같은 건물 이웃은 먼저 있었다고 하지 않음", () => {
    expect(shareLine({ name: "새집", finds: [{ ...find, relation: "neighbor" }] })).toBe(
      "새집 건물에 2007년에는 옛집도 있었어요.",
    );
  });
  it("기록 없음", () => {
    expect(shareLine({ name: "새집", finds: [] })).toContain("안 나왔어요");
  });
});

describe("다른 맛집", () => {
  it("모든 가게에 파 볼 만한 다른 주소를 안내", () => {
    for (const shop of shops) {
      const next = nextShops(shop, 3);
      expect(next).toHaveLength(3);
      expect(next.every((s) => s.finds.length > 0 && s.address.jibun !== shop.address.jibun)).toBe(true);
    }
  });
});

describe("박물관", () => {
  it("처음부터 다시 파도 찾은 간판 유지", () => {
    const first = toSaved({ phase: "clean", depth: 3, hung: 1 }, ["a", "b"]);
    const again = toSaved(initialState, ["a", "b"], foundIn(JSON.stringify(first)));
    expect(again).toEqual({ hung: [], done: false, found: ["a"] });
  });
  it("이전 저장 형식과 깨진 값 처리", () => {
    expect(foundIn('{"hung":["a"],"done":true}')).toEqual(["a"]);
    expect(foundIn("{")).toEqual([]);
    expect(foundIn(null)).toEqual([]);
  });
  it("겹치는 간판은 한 번만, 오래된 순서", () => {
    const base = { region: "r", path: "/", name: "" };
    const old = { ...find, permitId: "old", openedOn: "1980-01-01" };
    const late = { ...find, permitId: "late" };
    const list = [
      { ...base, slug: "a", finds: [late, old] },
      { ...base, slug: "b", finds: [old] },
    ];
    const signs = collect(list, () => ["old", "late", "gone"]);
    expect(signs.map((s) => [s.find.permitId, s.shop.slug])).toEqual([["old", "a"], ["late", "a"]]);
    expect(digKey(list[0]!)).toBe("yeogi:dig:r/a");
  });
});
