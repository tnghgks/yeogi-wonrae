import { sharePayload } from "@/features/share/line";
import { Strata } from "@/features/strata/Strata";
import { nextShops, shopPath } from "@/lib/shops/data";
import { koreanDate } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { DigExperience } from "./DigExperience";
import styles from "./DigSection.module.css";
import { Records } from "./Records";

export function DigSection({ shop }: { shop: Shop }) {
  return (
    <>
      <DigExperience shop={shop} share={sharePayload(shop)} nextPath={shopPath(nextShops(shop, 1)[0]!)} />
      <Records className={styles.records}>
        <Strata shop={shop} />
      </Records>
      <p className={styles.note}>
        같은 주소의 다른 층이나 옆 칸일 수 있어요. 이름은 마지막에 등록된 상호, 기간은 인허가일과
        폐업일 기준이고, 간판 모양과 땅속 소품은 상상해서 그렸어요. 행정안전부 식품 인허가 기록,{" "}
        {koreanDate(shop.permitsAsOf)} 기준.
      </p>
    </>
  );
}
