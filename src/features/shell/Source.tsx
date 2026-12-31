import { weekLabel } from "@/lib/shops/labels";

export function Source({ week }: { week: string }) {
  return <a href="https://www.genrank.com">출처: GenRank.com, {weekLabel(week)} 측정</a>;
}
