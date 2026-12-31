import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, IBM_Plex_Sans_KR } from "next/font/google";
import Link from "next/link";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import styles from "./layout.module.css";

const title = Black_Han_Sans({ weight: "400", variable: "--font-title", preload: false });
const body = IBM_Plex_Sans_KR({ weight: ["400", "700"], variable: "--font-body", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "AI가 추천한 맛집 앞을 파면, 그 주소에 있던 옛 음식점이 나와요.",
  twitter: { card: "summary_large_image" },
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffc61a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${title.variable} ${body.variable}`}>
      <body>
        <noscript>
          <style>{".needs-js{display:none!important}"}</style>
        </noscript>
        <header className={styles.header}>
          <Link href="/">{SITE_NAME}</Link>
          <Link href="/museum">내 박물관</Link>
        </header>
        <main className={styles.main}>{children}</main>
        <footer className={styles.footer}>
          <p>
            AI 추천 출처: <a href="https://www.genrank.com">GenRank.com</a>
            <br />옛 가게 출처: 행정안전부 식품 인허가 기록
          </p>
          <Link href="/about">기록을 읽는 법과 한계</Link>
        </footer>
      </body>
    </html>
  );
}
