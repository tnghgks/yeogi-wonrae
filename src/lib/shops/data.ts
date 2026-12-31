import seongdong from "../../../data/shops/seoul-seongdong.json";
import { REGIONS, type RegionSlug } from "../regions";
import { shopsSchema, type Shop } from "./schema";

const shopsByRegion: Partial<Record<RegionSlug, Shop[]>> = {
  "seoul-seongdong": shopsSchema.parse(seongdong),
};

export const publishedRegions = Object.keys(shopsByRegion) as RegionSlug[];

export function getRegion(slug: string) {
  const region = publishedRegions.find((r) => r === slug);
  return region ? { slug: region, name: REGIONS[region].name, shops: shopsByRegion[region]! } : null;
}

export function getShop(regionSlug: string, param: string): Shop | null {
  const slug = decodeURIComponent(param).normalize("NFC");
  return getRegion(regionSlug)?.shops.find((s) => s.slug === slug) ?? null;
}

export const shopPath = (shop: Pick<Shop, "region" | "slug">) =>
  `/${shop.region}/${encodeURIComponent(shop.slug)}`;

export const pickedBy = (shop: Shop) => [...new Set(shop.picks.flatMap((p) => p.models))].sort();

export const latestWeek = (shops: Shop[]) =>
  shops.flatMap((s) => s.picks.map((p) => p.weekStart)).sort().at(-1)!;

// 목록 순서로 돌면서 옛 가게가 있고 주소가 다른 곳만 고름
export function nextShops(shop: Shop, count: number): Shop[] {
  const { shops } = getRegion(shop.region)!;
  const at = shops.findIndex((s) => s.slug === shop.slug);
  return [...shops.slice(at + 1), ...shops.slice(0, at)]
    .filter((s) => s.finds.length > 0 && s.address.jibun !== shop.address.jibun)
    .slice(0, count);
}

export const featured = getShop("seoul-seongdong", "능동미나리")!;
