import { Source } from "@/features/shell/Source";
import { ShopRecords } from "@/features/shops/ShopRecords";
import { sharePayload } from "@/features/share/line";
import { getRegion, latestWeek, nextShops, pickedBy, shopPath } from "@/lib/shops/data";
import type { Shop } from "@/lib/shops/schema";
import { DigExperience } from "./DigExperience";

export function DigPage({ shop }: { shop: Shop }) {
  const { slug, region, name, openedOn, finds, permitsAsOf } = shop;

  return (
    <main>
      <DigExperience
        shop={{ slug, region, name, openedOn, finds, permitsAsOf }}
        pickCount={pickedBy(shop).length}
        source={<Source week={latestWeek([shop])} />}
        region={{ name: getRegion(region)!.name, path: `/${region}` }}
        nextPath={shopPath(nextShops(shop, 1)[0]!)}
        share={sharePayload(shop)}
      >
        <ShopRecords shop={shop} />
      </DigExperience>
    </main>
  );
}
