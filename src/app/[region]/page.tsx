import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopList, type ShopRow } from "@/features/shops/ShopList";
import { getRegion, latestWeek, pickedBy, publishedRegions, shopPath } from "@/lib/shops/data";
import { kindOf, koreanDate, yearOf } from "@/lib/shops/labels";
import styles from "./page.module.css";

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
    .map((shop): ShopRow => {
      const find = shop.finds[0];
      return {
        path: shopPath(shop),
        name: shop.name,
        kinds: shop.picks.map((p) => kindOf(p.questionSlug)),
        pickCount: pickedBy(shop).length,
        find: find ? { name: find.name, year: yearOf(find.closedOn) } : null,
        findCount: shop.finds.length + shop.hiddenFindCount,
      };
    })
    .sort((a, b) => b.pickCount - a.pickCount || a.name.localeCompare(b.name, "ko"));
  const kinds = ["한식", "중식", "일식", "양식", "카페"].filter((k) => rows.some((r) => r.kinds.includes(k)));

  return (
    <>
      <div className={styles.intro}>
        <h1>{region.name} 맛집, 원래 뭐였지?</h1>
        <p>
          AI에게 {region.name} 맛집을 물었을 때 나온 가게 중 주소를 확인한 {rows.length}곳이에요.
          추천을 많이 받은 순서예요.
        </p>
        <p>
          출처: <a href="https://www.genrank.com">GenRank.com</a>, {koreanDate(latestWeek(region.shops))} 주 측정
        </p>
      </div>
      <ShopList rows={rows} kinds={kinds} />
    </>
  );
}
