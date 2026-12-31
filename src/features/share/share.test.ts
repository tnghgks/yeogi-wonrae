import { describe, expect, it } from "vitest";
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
