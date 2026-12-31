import type { MuseumShop } from "./Museum";

// 같은 주소의 맛집 두 곳에서 나온 간판은 한 번만, 오래된 순서로
export function collect(shops: MuseumShop[], foundOf: (shop: MuseumShop) => string[]) {
  const signs = new Map<string, { find: MuseumShop["finds"][number]; shop: MuseumShop }>();
  for (const shop of shops) {
    const found = new Set(foundOf(shop));
    for (const find of shop.finds) {
      if (found.has(find.permitId) && !signs.has(find.permitId)) signs.set(find.permitId, { find, shop });
    }
  }
  return [...signs.values()].sort((a, b) => a.find.openedOn.localeCompare(b.find.openedOn));
}
