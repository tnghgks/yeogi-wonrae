import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DigSection } from "@/features/dig/DigSection";
import { ShareButton } from "@/features/share/ShareButton";
import { shareLine, sharePayload } from "@/features/share/line";
import { getRegion, getShop, nextShops, pickedBy, publishedRegions, shopPath } from "@/lib/shops/data";
import { koreanDate, questionUrl } from "@/lib/shops/labels";
import { REPO_URL } from "@/lib/site";
import styles from "./page.module.css";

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
        <DigSection shop={shop} />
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

      <nav className={styles.actions} aria-label="찾아가기와 공유">
        <a href={`https://map.naver.com/p/search/${query}`}>네이버 지도에서 찾기</a>
        <a href={`https://map.kakao.com/?q=${query}`}>카카오맵에서 찾기</a>
        <ShareButton {...sharePayload(shop)} />
      </nav>

      <section aria-labelledby="next">
        <h2 id="next" className={styles.heading}>
          {region.name} 다른 맛집도 파 보기
        </h2>
        <ul className={styles.next}>
          {nextShops(shop, 3).map((s) => (
            <li key={s.slug}>
              <Link href={shopPath(s)}>{s.name}</Link>
            </li>
          ))}
        </ul>
      </section>

      <p className={styles.note}>
        <a href={issue}>잘못된 기록 알려주기</a>
      </p>
    </>
  );
}
