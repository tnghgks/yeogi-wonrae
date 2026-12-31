import { describe, expect, it } from "vitest";
import { type Signable, signsOf } from "@/features/signs/design";
import { digKey, foundIn, initialState, toSaved } from "../dig/machine";
import { arrange, collect } from "./collect";
import type { MuseumShop } from "./Museum";

const shopOf = (slug: string, finds: Signable[]): MuseumShop => {
  const signs = signsOf(finds);
  return { region: "r", path: "/", name: "", slug, finds: finds.map((f) => ({ find: f, sign: signs.get(f.permitId)! })) };
};
const find = (permitId: string, openedOn: string, kind: string): Signable => ({
  permitId,
  name: permitId,
  openedOn,
  closedOn: "2015-01-01",
  kind,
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
    const old = find("old", "1980-01-01", "한식");
    const list = [shopOf("a", [find("late", "2007-01-02", "커피숍"), old]), shopOf("b", [old])];
    const signs = collect(list, () => ["old", "late", "gone"]);
    expect(signs.map((s) => [s.sign.id, s.shop.slug])).toEqual([["old", "a"], ["late", "a"]]);
    expect(digKey(list[0]!)).toBe("yeogi:dig:r/a");
  });
  it("연도순은 10년 단위, 업종별은 정해진 순서로 묶음", () => {
    const finds = [
      find("a", "2007-01-02", "커피숍"),
      find("b", "1984-01-01", "한식"),
      find("c", "1989-01-01", "기타"),
      find("d", "2001-01-01", "분식"),
    ];
    const signs = collect([shopOf("s", finds)], () => ["a", "b", "c", "d"]);
    const shape = (order: "연도순" | "업종별") => arrange(signs, order).map(([t, l]) => [t, l.map((s) => s.sign.id).join("")]);
    expect(shape("연도순")).toEqual([["1980년대", "bc"], ["2000년대", "da"]]);
    expect(shape("업종별")).toEqual([["한식", "bd"], ["카페", "a"], ["기타", "c"]]);
  });
});
