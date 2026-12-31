import { shopPath } from "@/lib/shops/data";
import { periodOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";

export function shareLine(shop: Pick<Shop, "name" | "finds">): string {
  const find = shop.finds[0];
  if (!find) return `${shop.name} 앞을 파 봤는데, 옛 음식점 기록은 안 나왔어요.`;
  return find.relation === "before"
    ? `같은 주소에 ${periodOf(find)}년엔 ${find.name}, 지금은 ${shop.name}.`
    : `${shop.name} 건물에 ${periodOf(find)}년에는 ${find.name}도 있었어요.`;
}

export const sharePayload = (shop: Shop) => ({
  title: `${shop.name}, 여기 원래 뭐였지?`,
  text: shareLine(shop),
  path: shopPath(shop),
});
