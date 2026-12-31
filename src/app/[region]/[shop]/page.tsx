import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DigExperience } from "@/features/dig/DigExperience";
import { Records } from "@/features/dig/Records";
import { Strata } from "@/features/strata/Strata";
import { getRegion, getShop, pickedBy, publishedRegions, shopPath } from "@/lib/shops/data";
import { koreanDate, questionUrl, yearOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { REPO_URL } from "@/lib/site";
import styles from "./page.module.css";

export const dynamicParams = false;
export const generateStaticParams = () =>
  publishedRegions.flatMap((region) => getRegion(region)!.shops.map((s) => ({ region, shop: s.slug })));

// 2단계 휴대폰 시험이 끝날 때까지 한 곳만 공개
const DIGGABLE = new Set(["능동미나리"]);

function summary(shop: Shop): string {
  const first = shop.finds[0];
  if (!first) return `${shop.name} 주소에서는 옛 음식점 기록이 나오지 않았어요.`;
  const period = `${yearOf(first.openedOn)}~${yearOf(first.closedOn)}년`;
  const rest = shop.finds.length + shop.hiddenFindCount - 1;
  return `${shop.name} 주소에서 나온 옛 음식점: ${first.name}(${period})${rest > 0 ? ` 외 ${rest}곳` : ""}`;
}

export async function generateMetadata({ params }: PageProps<"/[region]/[shop]">): Promise<Metadata> {
  const { region, shop: slug } = await params;
  const shop = getShop(region, slug);
  if (!shop) return {};
  const title = `${shop.name}, 여기 원래 뭐였지?`;
  const description = summary(shop);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: shopPath(shop) },
    openGraph: { title, description, url: shopPath(shop) },
  };
}

export default async function ShopPage({ params }: PageProps<"/[region]/[shop]">) {
  const { region: regionSlug, shop: slug } = await params;
  const region = getRegion(regionSlug);
  const shop = getShop(regionSlug, slug);
  if (!region || !shop) notFound();

  const address = shop.address.road ?? shop.address.jibun;
  const query = encodeURIComponent(`${region.name} ${shop.name}`);
  const issue = `${REPO_URL}/issues/new?title=${encodeURIComponent(`기록 제보: ${shop.name}`)}`;

  return (
    <>
      <header className={styles.head}>
        <Link href={`/${region.slug}`}>{region.name} 맛집 전체</Link>
        <h1>{shop.name}</h1>
        <p>
          {address}
          <br />
          AI {pickedBy(shop).length}곳이 추천했어요.
        </p>
      </header>

      <section aria-labelledby="finds">
        <h2 id="finds" className={styles.heading}>
          여기 원래 뭐였지?
        </h2>
        {DIGGABLE.has(shop.slug) ? (
          <>
            <DigExperience shop={shop} today={shop.permitsAsOf} />
            <Records className={styles.records}>
              <Strata shop={shop} />
            </Records>
          </>
        ) : (
          <Strata shop={shop} />
        )}
        <p className={styles.note}>
          같은 주소의 다른 층이나 옆 칸일 수 있어요. 이름은 마지막에 등록된 상호, 기간은 인허가일과
          폐업일 기준이고, 간판 모양과 땅속 소품은 상상해서 그렸어요. 행정안전부 식품 인허가 기록,{" "}
          {koreanDate(shop.permitsAsOf)} 기준.
        </p>
      </section>

      <section aria-labelledby="picks">
        <h2 id="picks" className={styles.heading}>
          AI는 이렇게 추천했어요
        </h2>
        {shop.picks.map((pick) => (
          <article key={pick.questionSlug} className={styles.pick}>
            <h3>“{pick.question}”</h3>
            <p>{pick.models.join(", ")}</p>
            {pick.quote && (
              <blockquote>
                <p>{pick.quote.text}</p>
                <cite>{pick.quote.model}</cite>
              </blockquote>
            )}
            <p>
              출처: <a href={questionUrl(pick.questionSlug)}>GenRank.com 답변 원문</a>,{" "}
              {koreanDate(pick.weekStart)} 주 측정
            </p>
          </article>
        ))}
      </section>

      <nav className={styles.actions} aria-label="가게 찾아가기">
        <a href={`https://map.naver.com/p/search/${query}`}>네이버 지도에서 찾기</a>
        <a href={`https://map.kakao.com/?q=${query}`}>카카오맵에서 찾기</a>
      </nav>
      <p className={styles.note}>
        <a href={issue}>잘못된 기록 알려주기</a>
      </p>
    </>
  );
}
