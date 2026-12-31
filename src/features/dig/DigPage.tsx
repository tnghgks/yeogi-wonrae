import { ShopRecords } from "@/features/shops/ShopRecords";
import { sharePayload } from "@/features/share/line";
import { getRegion, latestWeek, nextShops, pickedBy, shopPath } from "@/lib/shops/data";
import { weekLabel } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { DigExperience } from "./DigExperience";

export function DigPage({ shop, heading }: { shop: Shop; heading?: string }) {
  const { slug, region, name, openedOn, finds, permitsAsOf } = shop;

  return (
    <main>
      <DigExperience
        shop={{ slug, region, name, openedOn, finds, permitsAsOf }}
        heading={heading}
        pickCount={pickedBy(shop).length}
        source={
          <a href="https://www.genrank.com">출처: GenRank.com, {weekLabel(latestWeek([shop]))} 측정</a>
        }
        region={{ name: getRegion(region)!.name, path: `/${region}` }}
        nextPath={shopPath(nextShops(shop, 1)[0]!)}
        share={sharePayload(shop)}
      >
        <ShopRecords shop={shop} />
      </DigExperience>
    </main>
  );
}
