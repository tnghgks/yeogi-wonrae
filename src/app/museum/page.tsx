import type { Metadata } from "next";
import { Museum, type MuseumShop } from "@/features/museum/Museum";
import { signsOf } from "@/features/signs/design";
import { Page } from "@/features/shell/Page";
import { getRegion, publishedRegions, shopPath } from "@/lib/shops/data";

export const metadata: Metadata = {
  title: "내 박물관",
  description: "맛집 앞을 파서 찾은 옛 음식점 간판을 모아 두는 곳이에요.",
  alternates: { canonical: "/museum" },
};

export default function MuseumPage() {
  const shops = publishedRegions.flatMap((region) =>
    getRegion(region)!.shops.filter((s) => s.finds.length > 0).map((s): MuseumShop => {
      const signs = signsOf(s.finds);
      return {
        region: s.region,
        slug: s.slug,
        name: s.name,
        path: shopPath(s),
        finds: s.finds.map(({ permitId, name, openedOn, closedOn, kind }) => ({
          find: { name, openedOn, closedOn, kind },
          sign: signs.get(permitId)!,
        })),
      };
    }),
  );
  const region = getRegion(publishedRegions[0]!)!;
  const list = { href: `/${region.slug}`, label: region.name };
  return (
    <Page link={list} dark>
      <Museum shops={shops} listPath={list.href} />
    </Page>
  );
}
