import type { Metadata, Viewport } from "next";
import { Black_Han_Sans } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// 대체 글꼴(Arial)이 없는 안드로이드에서 글꼴 대기가 바로 실패하지 않도록 끔
const title = Black_Han_Sans({
  weight: "400",
  variable: "--font-title",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "AI가 추천한 맛집 앞을 파면, 그 주소에 있던 옛 음식점이 나와요.",
  twitter: { card: "summary_large_image" },
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#e8e6e1", viewportFit: "cover" };

// 자바스크립트가 없으면 파기 화면 대신 기록을 바로 보여 줌
const plain = `
.needs-js{display:none!important}
[data-screen],[data-screen]>div{position:static!important}
[data-screen]>div::before{content:none!important}
[data-screen]>div>div{min-height:0!important}
[data-sheet]{display:block!important;position:static!important;max-height:none!important;margin:0 auto!important}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={title.variable}>
      <body>
        <noscript>
          <style>{plain}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
