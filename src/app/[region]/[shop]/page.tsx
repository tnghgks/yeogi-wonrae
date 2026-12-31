import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DigPage } from "@/features/dig/DigPage";
import { shareLine } from "@/features/share/line";
import { getRegion, getShop, publishedRegions, shopPath } from "@/lib/shops/data";

export const dynamicParams = false;
export const generateStaticParams = () =>
  publishedRegions.flatMap((region) => getRegion(region)!.shops.map((s) => ({ region, shop: s.slug })));

export async function generateMetadata({ params }: PageProps<"/[region]/[shop]">): Promise<Metadata> {
  const { region, shop: slug } = await params;
  const shop = getShop(region, slug);
  if (!shop) return {};
  const title = `${shop.name}, 여기 원래 뭐였지?`;
  const description = shareLine(shop);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: shopPath(shop) },
    openGraph: { title, description, url: shopPath(shop) },
  };
}

export default async function ShopPage({ params }: PageProps<"/[region]/[shop]">) {
  const { region, shop: slug } = await params;
  const shop = getShop(region, slug);
  if (!shop) notFound();
  return <DigPage shop={shop} />;
}
