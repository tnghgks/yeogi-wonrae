import { notFound } from "next/navigation";
import { cardSize, shareCard } from "@/features/share/card";
import { getRegion, getShop, publishedRegions } from "@/lib/shops/data";

export const alt = "맛집 이름과 같은 주소에 있던 옛 음식점 간판";
export const size = cardSize;
export const contentType = "image/png";
export const dynamicParams = false;
export const generateStaticParams = () =>
  publishedRegions.flatMap((region) => getRegion(region)!.shops.map((s) => ({ region, shop: s.slug })));

export default async function Image({ params }: { params: Promise<{ region: string; shop: string }> }) {
  const { region, shop: slug } = await params;
  const shop = getShop(region, slug);
  if (!shop) notFound();
  return shareCard(shop);
}
