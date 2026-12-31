import Link from "next/link";
import { Strata } from "@/features/strata/Strata";
import { getRegion, getShop, publishedRegions, shopPath } from "@/lib/shops/data";
import styles from "./page.module.css";

export default function Home() {
  const featured = getShop("seoul-seongdong", "능동미나리")!;

  return (
    <>
      <section className={styles.intro}>
        <h1>AI가 추천한 맛집, 여기 원래 뭐였지?</h1>
        <p>맛집 앞을 파 내려가면 같은 주소에 있던 옛 음식점이 나와요.</p>
        {publishedRegions.map((slug) => {
          const region = getRegion(slug)!;
          return (
            <Link key={slug} href={`/${slug}`} className={styles.go}>
              {region.name} 맛집 {region.shops.length}곳 보기
            </Link>
          );
        })}
      </section>
      <section aria-label={`${featured.name} 옛 가게`}>
        <Strata shop={featured} />
        <p className={styles.more}>
          <Link href={shopPath(featured)}>{featured.name} 기록 자세히 보기</Link>
        </p>
      </section>
    </>
  );
}
