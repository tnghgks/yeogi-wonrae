export const REGIONS = {
  "seoul-seongdong": { name: "성수", district: "서울특별시 성동구", permitCode: "3030000" },
  "seoul-jung": { name: "을지로", district: "서울특별시 중구", permitCode: "3010000" },
  "seoul-jongno": { name: "종로", district: "서울특별시 종로구", permitCode: "3000000" },
} as const;

export type RegionSlug = keyof typeof REGIONS;

export const LEAVES = [
  "places-dining",
  "places-dining-korean",
  "places-dining-western",
  "places-dining-japanese",
  "places-dining-chinese",
  "places-cafes",
] as const;

export function isRegion(value: string): value is RegionSlug {
  return Object.hasOwn(REGIONS, value);
}
