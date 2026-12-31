import { describe, expect, it } from "vitest";
import { getRegion } from "@/lib/shops/data";
import { groupOf, newestFirst } from "@/lib/shops/labels";
import { linesOf, signsOf, widthOf } from "./design";

const { shops } = getRegion("seoul-seongdong")!;
const finds = shops.flatMap((s) => s.finds);

describe("간판", () => {
  it("한 자리에서 같은 모양이 연달아 나오지 않음", () => {
    for (const shop of shops) {
      const signs = signsOf(shop.finds);
      const designs = newestFirst(shop.finds).map((f) => signs.get(f.permitId)!.design);
      designs.slice(1).forEach((d, i) => expect(d).not.toBe(designs[i]));
    }
  });
  it("다시 계산해도, 순서가 달라도 같은 간판", () => {
    for (const { finds } of shops) expect(signsOf(finds.toReversed())).toEqual(signsOf(finds));
  });
  it("여러 맛집에서 나온 같은 가게는 같은 간판", () => {
    const seen = new Map<string, string>();
    for (const sign of shops.flatMap((s) => [...signsOf(s.finds).values()])) {
      expect(seen.get(sign.id) ?? sign.design).toBe(sign.design);
      seen.set(sign.id, sign.design);
    }
  });
  it("이름의 글자를 바꾸지 않음", () => {
    for (const { name } of finds) {
      const plain = (text: string) => text.replaceAll(" ", "");
      expect(plain(linesOf(name).map((l) => l.text).join(""))).toBe(plain(name));
    }
  });
  it("모든 이름이 간판 안에 들어가고 읽을 수 있는 크기", () => {
    for (const sign of shops.flatMap((s) => [...signsOf(s.finds).values()])) {
      expect(sign.w).toBeLessThanOrEqual(2.31);
      expect(sign.h).toBeLessThanOrEqual(1.61);
      if (sign.vertical) continue;
      for (const { text, size } of sign.lines) {
        expect(widthOf(text) * size * sign.em).toBeLessThan(sign.w);
        expect(size * sign.em).toBeGreaterThan(0.09);
      }
    }
  });
});

it("업종 묶음", () => {
  const kinds = ["한식", "까페", "호프/통닭", "김밥(도시락)", "중국식", "경양식", "뷔페식", null];
  expect(kinds.map(groupOf)).toEqual(["한식", "카페", "주점", "한식", "중식", "양식", "기타", "기타"]);
});
