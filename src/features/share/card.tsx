import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { ERAS, eraOf } from "@/features/signs/era";
import { periodOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";

export const cardSize = { width: 1200, height: 630 };

const [title, body] = await Promise.all([
  readFile(join(process.cwd(), "assets/BlackHanSans-Regular.ttf")),
  readFile(join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff")),
]);

const fit = (text: string, max: number, width: number) =>
  Math.max(40, Math.min(max, Math.floor(width / [...text].length)));

export function shareCard(shop: Shop) {
  const find = shop.finds[0];
  const era = find && eraOf(find.openedOn);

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
        fontFamily: "Pretendard",
      }}
    >
      <div style={{ fontSize: find ? 120 : 72, lineHeight: 1, letterSpacing: "-0.04em" }}>
        {find ? periodOf(find) : "옛 간판은 안 나왔어요"}
      </div>
      {find && era && (
        <div
          style={{
            display: "flex",
            padding: 10,
            background: ERAS[era].background,
            color: ERAS[era].ink,
            fontFamily: era === "minimal" ? "Pretendard" : "Black Han Sans",
            fontSize: fit(find.name, 130, 900),
            lineHeight: 1.15,
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "28px 56px",
              border: `4px solid ${era === "painted" ? ERAS[era].ink : ERAS[era].background}`,
            }}
          >
            {find.name}
          </div>
        </div>
      )}
      <div style={{ fontSize: fit(shop.name, 52, 1050) }}>{`${shop.name}, 여기 원래 뭐였지?`}</div>
    </div>,
    {
      ...cardSize,
      fonts: [
        { name: "Black Han Sans", data: title, weight: 400, style: "normal" },
        { name: "Pretendard", data: body, weight: 700, style: "normal" },
      ],
    },
  );
}
