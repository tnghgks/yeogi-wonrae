import type { Metadata } from "next";
import Link from "next/link";
import { SeoulMap } from "@/features/map/SeoulMap";
import { Source } from "@/features/shell/Source";
import { mapAreas, mapPins } from "@/lib/map/pins";
import { getRegion, latestWeek, publishedRegions } from "@/lib/shops/data";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const pins = mapPins();
  const regions = publishedRegions.map((slug) => getRegion(slug)!);
  return (
    <main>
      <SeoulMap
        title={SITE_NAME}
        pins={pins}
        area={mapAreas(pins)[0]!}
        listPath={`/${regions[0]!.slug}`}
        source={<Source week={latestWeek(regions.flatMap((r) => r.shops))} />}
      />
      <noscript>
        <p style={{ textAlign: "center" }}>
          AI가 추천한 맛집 앞을 파면, 그 주소에 있던 옛 음식점이 나와요.
          <br />
          {regions.map((r) => (
            <Link key={r.slug} href={`/${r.slug}`}>
              {r.name} 맛집 {r.shops.length}곳 보기
            </Link>
          ))}
        </p>
      </noscript>
    </main>
  );
}
