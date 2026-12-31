import { Black_Han_Sans, Do_Hyeon, Jua, Song_Myung } from "next/font/google";
import type { FontName } from "./design";

// 대체 글꼴(Arial)이 없는 안드로이드에서 글꼴 대기가 바로 실패하지 않도록 끔
const title = Black_Han_Sans({ weight: "400", preload: false, adjustFontFallback: false });
const cut = Do_Hyeon({ weight: "400", preload: false, adjustFontFallback: false });
const brush = Jua({ weight: "400", preload: false, adjustFontFallback: false });
const serif = Song_Myung({ weight: "400", preload: false, adjustFontFallback: false });

export type Fonts = Record<FontName, string>;

export async function loadFonts(text: string, names: readonly FontName[]): Promise<Fonts> {
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  const fonts: Fonts = {
    title: `${title.style.fontFamily}, ${body}`,
    cut: `${cut.style.fontFamily}, ${body}`,
    brush: `${brush.style.fontFamily}, ${body}`,
    serif: `${serif.style.fontFamily}, ${body}`,
    body,
  };
  await Promise.allSettled(
    [...new Set(names)].flatMap((name) =>
      (name === "body" ? [500, 700] : [400]).map((weight) => document.fonts.load(`${weight} 80px ${fonts[name]}`, text)),
    ),
  );
  return fonts;
}
