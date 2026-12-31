import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { type FontName, LINE_HEIGHT, type SignSpec, signsOf, STYLES } from "@/features/signs/design";
import { periodOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";

export const cardSize = { width: 1200, height: 630 };

// 파일 경로를 직접 적어야 배포에 필요한 파일만 포함됨
const files: Record<FontName, Promise<Buffer>> = {
  title: readFile(join(process.cwd(), "assets/BlackHanSans-Regular.ttf")),
  cut: readFile(join(process.cwd(), "assets/DoHyeon-Regular.ttf")),
  brush: readFile(join(process.cwd(), "assets/Jua-Regular.ttf")),
  serif: readFile(join(process.cwd(), "assets/SongMyung-Regular.ttf")),
  body: readFile(join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff")),
};
const fonts = await Promise.all(
  Object.entries(files).map(async ([name, file]) => ({ name, data: await file, style: "normal" as const })),
);

const fit = (text: string, max: number, width: number) =>
  Math.max(40, Math.min(max, Math.floor(width / [...text].length)));

const SIGN_BOX = { w: 1000, h: 280 };

function Sign({ spec: { ...spec } }: { spec: SignSpec }) {
  // 세로 간판은 작은 미리보기에서도 읽히도록 눕힘
  if (spec.vertical) [spec.w, spec.h] = [spec.h, spec.w];
  const { look, design } = spec;
  const u = Math.min(SIGN_BOX.w / spec.w, SIGN_BOX.h / spec.h);
  const rim = { tin: look.ink, glass: look.edge, flex: look.edge, bubble: look.accent }[design as string] ?? look.face;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: spec.w * u,
        height: spec.h * u,
        background: look.face,
        color: look.ink,
        border: `${u * 0.03}px solid ${rim}`,
        borderRadius: spec.round * u,
        fontFamily: STYLES[design].font,
        textShadow: design === "channel" ? `${u * 0.012}px ${u * 0.016}px 0 ${look.edge}` : "none",
      }}
    >
      {spec.lines.map(({ text, size }, i) => (
        <div
          key={i}
          style={{
            fontSize: spec.em * u * size,
            lineHeight: LINE_HEIGHT,
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
}

export function shareCard(shop: Shop) {
  const find = shop.finds[0];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "56px 64px",
        background: find ? "#17120f" : "#e8e6e1",
        color: find ? "#e8e6e1" : "#1a1816",
        fontFamily: "body",
      }}
    >
      <div style={{ fontSize: find ? 104 : 72, lineHeight: 1, letterSpacing: "-0.04em" }}>
        {find ? periodOf(find) : "옛 간판은 안 나왔어요"}
      </div>
      {find && <Sign spec={signsOf(shop.finds).get(find.permitId)!} />}
      <div style={{ fontSize: fit(shop.name, 48, 1050) }}>{`${shop.name}, 여기 원래 뭐였지?`}</div>
    </div>,
    { ...cardSize, fonts },
  );
}
