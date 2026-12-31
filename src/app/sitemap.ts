import type { MetadataRoute } from "next";
import { getRegion, publishedRegions, shopPath } from "@/lib/shops/data";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/about",
    ...publishedRegions.flatMap((r) => [`/${r}`, ...getRegion(r)!.shops.map(shopPath)]),
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
