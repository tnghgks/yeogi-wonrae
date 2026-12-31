import { type SignSpec, signsOf } from "@/features/signs/design";
import { newestFirst } from "@/lib/shops/labels";
import type { Find, Shop } from "@/lib/shops/schema";

const UNITS_PER_YEAR = 0.35;
const FIRST_STOP = 4.2;
const MIN_SPACING = 2.6;
const BELOW_LAST = 1.6;
const UNITS_PER_SECOND = 1.9;
const MIN_SECONDS = 3;
const MAX_SECONDS = 16;
// 간판이 없는 가게를 자동으로 끝까지 파는 시간
const MAX_AUTO_SECONDS = 3.8;
const YEAR_MS = 365.25 * 86_400_000;

export type Stop = { find: Find; sign: SignSpec; depth: number };

export type DigPlan = {
  stops: Stop[];
  bottom: number;
  // 초당 파는 깊이
  speed: number;
  anchors: { time: number; depth: number }[];
};

export function planDig(shop: Pick<Shop, "openedOn" | "finds">, today: string): DigPlan {
  const start = Date.parse(today);
  const depthOf = (time: number) => ((start - time) / YEAR_MS) * UNITS_PER_YEAR;
  const anchors = [{ time: start, depth: 0 }];

  let oldestDate = shop.openedOn;
  let previous = FIRST_STOP - MIN_SPACING;
  const signs = signsOf(shop.finds);
  const stops = newestFirst(shop.finds).map((find): Stop => {
    const time = Date.parse(find.closedOn);
    const depth = Math.max(depthOf(time), previous + MIN_SPACING);
    previous = depth;
    if (find.openedOn < oldestDate) oldestDate = find.openedOn;
    anchors.push({ time, depth });
    return { find, sign: signs.get(find.permitId)!, depth };
  });

  const oldest = Date.parse(oldestDate);
  const bottom = Math.max(depthOf(oldest), previous + BELOW_LAST, FIRST_STOP);
  anchors.push({ time: oldest, depth: bottom });

  const seconds = Math.min(stops.length ? MAX_SECONDS : MAX_AUTO_SECONDS, Math.max(MIN_SECONDS, bottom / UNITS_PER_SECOND));
  return { stops, bottom, speed: bottom / seconds, anchors };
}

export function yearAt(plan: DigPlan, depth: number): number {
  const { anchors } = plan;
  const next = anchors.findIndex((a, i) => i > 0 && a.depth >= depth);
  const i = next < 0 ? anchors.length - 1 : next;
  const a = anchors[i - 1]!;
  const b = anchors[i]!;
  const t = Math.min(1, (depth - a.depth) / (b.depth - a.depth));
  return new Date(a.time + (b.time - a.time) * t).getUTCFullYear();
}
