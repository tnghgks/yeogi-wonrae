import Link from "next/link";
import { DigSection } from "@/features/dig/DigSection";
import { featured, getRegion, publishedRegions } from "@/lib/shops/data";
import styles from "./page.module.css";

export default function Home() {
  return (
    <>
      <section className={styles.intro}>
        <h1>AI가 추천한 맛집, 여기 원래 뭐였지?</h1>
        <p>맛집 앞을 파 내려가면 같은 주소에 있던 옛 음식점이 나와요.</p>
      </section>
      <section className={styles.dig} aria-label={`${featured.name} 옛 가게`}>
        <DigSection shop={featured} />
      </section>
      <nav className={styles.regions} aria-label="동네">
        {publishedRegions.map((slug) => {
          const region = getRegion(slug)!;
          return (
            <Link key={slug} href={`/${slug}`}>
              {region.name} 맛집 {region.shops.length}곳 보기
            </Link>
          );
        })}
      </nav>
    </>
  );
}
