import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { eraOf } from "@/features/strata/layout";
import { duration, periodOf, RELATIONS } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { SITE_NAME } from "@/lib/site";

export const cardSize = { width: 1200, height: 630 };

const font = await readFile(join(process.cwd(), "assets/BlackHanSans-Regular.ttf"));

const SIGNS = {
  painted: { background: "#f3ead2", color: "#a3221a", border: "8px solid #a3221a" },
  flex: { background: "#0a4a9c", color: "#ffc61a", border: "8px solid #0a4a9c" },
  minimal: { background: "#ffffff", color: "#1b1916", border: "8px solid #ffffff" },
};

const fit = (text: string, max: number, width: number) =>
  Math.max(40, Math.min(max, Math.floor(width / [...text].length)));

export function shareCard(shop: Shop) {
  const find = shop.finds[0];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#54321b",
        color: "#fbf7ec",
        fontFamily: "Black Han Sans",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          height: 250,
          padding: "0 64px",
          background: "#ffc61a",
          color: "#1b1916",
          borderBottom: "20px solid #1b1916",
        }}
      >
        <div style={{ fontSize: 44 }}>{SITE_NAME}</div>
        <div style={{ fontSize: fit(shop.name, 104, 1050) }}>{shop.name}</div>
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "0 64px",
        }}
      >
        {find ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div
              style={{
                display: "flex",
                padding: "20px 40px",
                fontSize: fit(find.name, 120, 960),
                lineHeight: 1.2,
                ...SIGNS[eraOf(find.openedOn)],
              }}
            >
              {find.name}
            </div>
            <div style={{ marginTop: 28, fontSize: 52 }}>
              {`${periodOf(find)}, ${duration(find.openedOn, find.closedOn)}`}
            </div>
            <div style={{ marginTop: 8, fontSize: 36, color: "#f0dcc4" }}>{RELATIONS[find.relation]}</div>
          </div>
        ) : (
          <div style={{ fontSize: 60, lineHeight: 1.3 }}>파 봤는데 옛 음식점 기록은 안 나왔어요</div>
        )}
      </div>
    </div>,
    { ...cardSize, fonts: [{ name: "Black Han Sans", data: font, weight: 400, style: "normal" }] },
  );
}
