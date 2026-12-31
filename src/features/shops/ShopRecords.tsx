import Link from "next/link";
import { getRegion, pickedBy } from "@/lib/shops/data";
import { duration, koreanDate, periodOf, questionUrl, RELATIONS } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { REPO_URL } from "@/lib/site";
import styles from "./ShopRecords.module.css";

export function ShopRecords({ shop }: { shop: Shop }) {
  const place = encodeURIComponent(`${getRegion(shop.region)!.name} ${shop.name}`);
  const issue = `${REPO_URL}/issues/new?title=${encodeURIComponent(`기록 제보: ${shop.name}`)}`;

  return (
    <div className={styles.records}>
      <h2>{shop.name}</h2>
      <p>{shop.address.road ?? shop.address.jibun}</p>
      <p className={styles.links}>
        <a href={`https://map.naver.com/p/search/${place}`}>네이버 지도</a>
        <a href={`https://map.kakao.com/?q=${place}`}>카카오맵</a>
      </p>

      <details open>
        <summary>옛 가게 기록</summary>
        {shop.finds.length === 0 ? (
          <p>이 주소에서 문을 닫은 음식점 기록은 없어요.</p>
        ) : (
          <ul>
            {shop.finds.map((find) => (
              <li key={find.permitId}>
                <h4>{find.name}</h4>
                <p>
                  {periodOf(find)}, {duration(find.openedOn, find.closedOn)}
                </p>
                <small>
                  {[RELATIONS[find.relation], find.kind, find.floor, find.area && `${find.area}㎡`].filter(Boolean).join(", ")}
                  <br />
                  <time dateTime={find.openedOn}>{koreanDate(find.openedOn)}</time> 인허가,{" "}
                  <time dateTime={find.closedOn}>{koreanDate(find.closedOn)}</time> 폐업
                </small>
              </li>
            ))}
          </ul>
        )}
        {shop.hiddenFindCount > 0 && <p>이 주소엔 {shop.hiddenFindCount}곳이 더 있었어요.</p>}
      </details>

      <section>
        <h3>AI {pickedBy(shop).length}곳이 추천했어요</h3>
        <ul>
          {shop.picks.map((pick) => (
            <li key={pick.questionSlug}>
              <h4>“{pick.question}”</h4>
              {pick.quote && <blockquote>{pick.quote.text}</blockquote>}
              <small>
                {pickedLine(pick)}
                <br />
                출처: <a href={questionUrl(pick.questionSlug)}>GenRank.com 답변 원문</a>, {koreanDate(pick.weekStart)} 주
                측정
              </small>
            </li>
          ))}
        </ul>
      </section>

      <p className={styles.note}>
        행정안전부 식품 인허가 기록, {koreanDate(shop.permitsAsOf)} 기준이에요. 같은 주소의 다른 층이나 옆 칸일 수
        있어요. 건물과 간판 모양, 땅속 물건은 상상해서 그렸어요. <Link href="/about">기록을 읽는 법</Link>{" "}
        <a href={issue}>잘못된 기록 알려주기</a>
      </p>
    </div>
  );
}

function pickedLine({ quote, models }: Shop["picks"][number]) {
  if (!quote) return `${models.join(", ")} 추천`;
  const others = models.filter((m) => m !== quote.model);
  return `${quote.model} 답변${others.length > 0 ? `, ${others.join(", ")}도 추천` : ""}`;
}
