import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopList, type ShopRow } from "@/features/shops/ShopList";
import { getRegion, latestWeek, pickedBy, publishedRegions, shopPath } from "@/lib/shops/data";
import { Page } from "@/features/shell/Page";
import { kindOf, koreanDate } from "@/lib/shops/labels";

export const dynamicParams = false;
export const generateStaticParams = () => publishedRegions.map((region) => ({ region }));

export async function generateMetadata({ params }: PageProps<"/[region]">): Promise<Metadata> {
  const { region: slug } = await params;
  const region = getRegion(slug);
  if (!region) return {};
  return {
    title: `${region.name} 맛집, 원래 뭐였지?`,
    description: `AI가 추천한 ${region.name} 맛집 ${region.shops.length}곳과 같은 주소에 있던 옛 음식점 기록이에요.`,
    alternates: { canonical: `/${region.slug}` },
  };
}

export default async function RegionPage({ params }: PageProps<"/[region]">) {
  const { region: slug } = await params;
  const region = getRegion(slug);
  if (!region) notFound();

  const rows = region.shops
    .toSorted((a, b) => pickedBy(b).length - pickedBy(a).length || a.name.localeCompare(b.name, "ko"))
    .map(
      (shop): ShopRow => ({
        path: shopPath(shop),
        name: shop.name,
        kinds: shop.picks.map((p) => kindOf(p.questionSlug)),
        findCount: shop.finds.length,
      }),
    );
  const kinds = ["한식", "중식", "일식", "양식", "카페"].filter((k) => rows.some((r) => r.kinds.includes(k)));

  return (
    <Page link={{ href: "/museum", label: "박물관" }}>
      <h1>{region.name}</h1>
      <p>
        AI가 많이 추천한 순서예요.
        <br />
        출처: <a href="https://www.genrank.com">GenRank.com</a>, {koreanDate(latestWeek(region.shops))} 주 측정
      </p>
      <ShopList rows={rows} kinds={kinds} />
    </Page>
  );
}
