import { CanvasTexture, SRGBColorSpace } from "three";
import { eraOf } from "@/features/strata/layout";
import { duration, RELATIONS, yearOf } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";

const INK = "#1b1916";
const YELLOW = "#ffc61a";
const BLUE = "#0a4a9c";
const PAPER = "#fbf7ec";

export const SIGN_RATIO = 2.4;
const W = 960;
const H = W / SIGN_RATIO;

export type Fonts = { title: string; body: string };

export async function loadFonts(texts: string[]): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement);
  const fonts = {
    title: css.getPropertyValue("--font-title").trim() || "sans-serif",
    body: css.getPropertyValue("--font-body").trim() || "sans-serif",
  };
  const text = `${texts.join("")}0123456789년개월~, 이주소에먼저있던가게같은건물에한달미만`;
  await Promise.allSettled([
    document.fonts.load(`400 80px ${fonts.title}`, text),
    document.fonts.load(`700 80px ${fonts.body}`, text),
  ]);
  return fonts;
}

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return { el, ctx: el.getContext("2d")! };
}

function texture(el: HTMLCanvasElement) {
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  if (ctx.measureText(text).width <= width) return [text];
  const chars = [...text];
  // 가운데에 가장 가까운 띄어쓰기에서 두 줄로 나눔
  const middle = chars.length / 2;
  const spaces = chars.flatMap((c, i) => (c === " " || c === "(" ? [i] : []));
  const cut = spaces.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0] ?? Math.ceil(middle);
  return [chars.slice(0, cut).join("").trim(), chars.slice(cut).join("").trim()].filter(Boolean);
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  max: number,
  box: { x: number; y: number; w: number; h: number },
) {
  let size = max;
  let lines: string[] = [];
  for (; size > 24; size -= 6) {
    ctx.font = font(size);
    lines = size > max * 0.55 && ctx.measureText(text).width <= box.w ? [text] : wrap(ctx, text, box.w);
    const fits = lines.every((l) => ctx.measureText(l).width <= box.w) && lines.length * size * 1.15 <= box.h;
    if (fits) break;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => {
    ctx.fillText(line, box.x + box.w / 2, box.y + box.h / 2 + (i - (lines.length - 1) / 2) * size * 1.15);
  });
}

export function signFront(find: Find, fonts: Fonts) {
  const { el, ctx } = canvas(W, H);
  const era = eraOf(find.openedOn);
  const title = (size: number) => `400 ${size}px ${fonts.title}`;
  const body = (size: number) => `700 ${size}px ${fonts.body}`;

  if (era === "painted") {
    ctx.fillStyle = "#f3ead2";
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#a3221a";
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.fillStyle = "#a3221a";
    drawText(ctx, find.name, title, 210, { x: 70, y: 50, w: W - 140, h: H - 100 });
  } else if (era === "flex") {
    ctx.fillStyle = BLUE;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#c22d20";
    ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = YELLOW;
    drawText(ctx, find.name, title, 220, { x: 40, y: 20, w: W - 80, h: H - 100 });
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK;
    drawText(ctx, find.name, body, 130, { x: 90, y: 60, w: W - 180, h: H - 120 });
  }
  return texture(el);
}

export function signBack(find: Find, fonts: Fonts) {
  const { el, ctx } = canvas(W, H);
  ctx.fillStyle = "#c9c3b4";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = INK;
  for (const [x, y] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  const period = `${yearOf(find.openedOn)}~${yearOf(find.closedOn)}`;
  drawText(ctx, period, (s) => `400 ${s}px ${fonts.title}`, 170, { x: 60, y: 40, w: W - 120, h: 170 });
  drawText(ctx, duration(find.openedOn, find.closedOn), (s) => `700 ${s}px ${fonts.body}`, 72, {
    x: 60,
    y: 205,
    w: W - 120,
    h: 85,
  });
  drawText(ctx, RELATIONS[find.relation], (s) => `700 ${s}px ${fonts.body}`, 48, {
    x: 60,
    y: 295,
    w: W - 120,
    h: 70,
  });
  return texture(el);
}

export function dirtLayer() {
  const { el, ctx } = canvas(480, 480 / SIGN_RATIO);
  ctx.fillStyle = "#6b4022";
  ctx.fillRect(0, 0, el.width, el.height);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? "#54321b" : "#8a5a35";
    const size = 4 + ((i * 7) % 12);
    ctx.fillRect(((i * 0.618) % 1) * el.width, ((i * 0.7549 + 0.3) % 1) * el.height, size, size);
  }
  const map = texture(el);
  return {
    map,
    erase(u: number, v: number) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(u * el.width, v * el.height, 46, 0, Math.PI * 2);
      ctx.fill();
      map.needsUpdate = true;
    },
  };
}

export function label(text: string, fonts: Fonts, style: "shop" | "year") {
  const [w, h] = style === "shop" ? [960, 200] : [256, 112];
  const { el, ctx } = canvas(w, h);
  if (style === "shop") {
    ctx.fillStyle = BLUE;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = PAPER;
  drawText(ctx, text, (s) => `400 ${s}px ${fonts.title}`, style === "shop" ? 130 : 88, {
    x: 20,
    y: 10,
    w: w - 40,
    h: h - 20,
  });
  return texture(el);
}
