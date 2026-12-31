import { duration, koreanDate, RELATIONS, yearOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { eraOf, layoutStrata } from "./layout";
import styles from "./Strata.module.css";

export function Strata({ shop }: { shop: Shop }) {
  const layers = layoutStrata(shop, shop.permitsAsOf);

  return (
    <div className={styles.cut}>
      <p className={styles.street}>
        <span className={styles.year}>{yearOf(shop.permitsAsOf)}</span>
        <strong>{shop.name}</strong>
      </p>
      <ol className={styles.ground}>
        {layers.map((layer) => (
          <li
            key={layer.type === "find" ? layer.find.permitId : "opened"}
            style={{ paddingTop: layer.gap }}
            className={styles.layer}
          >
            {layer.emptyYears > 0 && (
              <p className={styles.empty}>{layer.emptyYears}년 동안은 음식점 기록이 없어요</p>
            )}
            {layer.type === "opened" ? (
              <p className={styles.opened}>
                <span className={styles.year}>{yearOf(layer.date)}</span>
                {shop.name} 인허가
              </p>
            ) : (
              <article className={styles.find}>
                <span className={styles.year}>{yearOf(layer.find.closedOn)}</span>
                <h3 className={`${styles.sign} ${styles[eraOf(layer.find.openedOn)]}`}>{layer.find.name}</h3>
                <p className={styles.facts}>
                  <strong>
                    {yearOf(layer.find.openedOn)}~{yearOf(layer.find.closedOn)},{" "}
                    {duration(layer.find.openedOn, layer.find.closedOn)}
                  </strong>
                  <br />
                  {RELATIONS[layer.find.relation]}
                  {layer.find.kind && ` · ${layer.find.kind}`}
                  {layer.find.floor && ` · ${layer.find.floor}`}
                  <br />
                  <time dateTime={layer.find.openedOn}>{koreanDate(layer.find.openedOn)}</time> 인허가,{" "}
                  <time dateTime={layer.find.closedOn}>{koreanDate(layer.find.closedOn)}</time> 폐업
                </p>
              </article>
            )}
          </li>
        ))}
        <li className={styles.bottom}>
          {shop.finds.length === 0
            ? "더 파 봐도 옛 음식점 기록이 안 나왔어요."
            : shop.hiddenFindCount > 0
              ? `이 주소엔 옛 가게가 ${shop.hiddenFindCount}곳 더 묻혀 있어요.`
              : "여기가 바닥이에요. 더 오래된 음식점 기록은 없어요."}
        </li>
      </ol>
    </div>
  );
}
