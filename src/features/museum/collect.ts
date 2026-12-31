import type { SignSpec } from "@/features/signs/design";
import { type Group, GROUPS, groupOf, yearOf } from "@/lib/shops/labels";
import type { MuseumShop } from "./Museum";

export type FoundSign = { find: MuseumShop["finds"][number]["find"]; sign: SignSpec; shop: MuseumShop };

// 같은 주소의 맛집 두 곳에서 나온 간판은 한 번만, 영업을 시작한 순서로
export function collect(shops: MuseumShop[], foundOf: (shop: MuseumShop) => string[]): FoundSign[] {
  const signs = new Map<string, FoundSign>();
  for (const shop of shops) {
    const found = new Set(foundOf(shop));
    for (const { find, sign } of shop.finds) {
      if (found.has(sign.id) && !signs.has(sign.id)) signs.set(sign.id, { find, sign, shop });
    }
  }
  return [...signs.values()].sort((a, b) => a.find.openedOn.localeCompare(b.find.openedOn));
}

export const ORDERS = ["연도순", "업종별"] as const;
export type Order = (typeof ORDERS)[number];

export function arrange(signs: FoundSign[], order: Order): [string, FoundSign[]][] {
  const titleOf = ({ find }: FoundSign) =>
    order === "업종별" ? groupOf(find.kind) : `${Math.floor(yearOf(find.openedOn) / 10) * 10}년대`;
  const groups = Object.entries(Object.groupBy(signs, titleOf)) as [string, FoundSign[]][];
  return order === "업종별"
    ? groups.sort(([a], [b]) => GROUPS.indexOf(a as Group) - GROUPS.indexOf(b as Group))
    : groups.sort(([a], [b]) => a.localeCompare(b));
}
