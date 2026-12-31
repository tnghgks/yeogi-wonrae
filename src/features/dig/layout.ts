import type { Find, Shop } from "@/lib/shops/schema";

export const UNITS_PER_YEAR = 0.35;
const FIRST_STOP = 2;
const MIN_SPACING = 2.4;
const BELOW_LAST = 2.2;
const YEARS_PER_SECOND = 5;
const MIN_SECONDS = 3;
const MAX_SECONDS = 24;
const YEAR_MS = 365.25 * 86_400_000;

export type Stop = {
  find: Find;
  depth: number;
  // 바로 위 가게와 이 가게 사이에 음식점 기록이 없는 햇수
  emptyYears: number;
};

export type DigPlan = {
  stops: Stop[];
  bottom: number;
  // 초당 파는 깊이
  speed: number;
  anchors: { time: number; depth: number }[];
};

export function planDig(
  shop: Pick<Shop, "openedOn" | "finds" | "hiddenFindCount">,
  today: string,
): DigPlan {
  const start = Date.parse(today);
  const depthOf = (time: number) => ((start - time) / YEAR_MS) * UNITS_PER_YEAR;
  const anchors = [{ time: start, depth: 0 }];

  let covered = shop.openedOn;
  let previous = FIRST_STOP - MIN_SPACING;
  const stops = shop.finds
    .toSorted((a, b) => b.closedOn.localeCompare(a.closedOn) || a.permitId.localeCompare(b.permitId))
    .map((find): Stop => {
      const time = Date.parse(find.closedOn);
      const depth = Math.max(depthOf(time), previous + MIN_SPACING);
      const gap = Math.floor((Date.parse(covered) - time) / YEAR_MS);
      previous = depth;
      if (find.openedOn < covered) covered = find.openedOn;
      anchors.push({ time, depth });
      return { find, depth, emptyYears: shop.hiddenFindCount > 0 ? 0 : Math.max(0, gap) };
    });

  const oldest = Date.parse(covered);
  const bottom = Math.max(depthOf(oldest), previous + BELOW_LAST, FIRST_STOP);
  anchors.push({ time: oldest, depth: bottom });

  const years = (start - oldest) / YEAR_MS;
  const seconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, years / YEARS_PER_SECOND));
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

export function depthAt(plan: DigPlan, date: string): number | null {
  const time = Date.parse(date);
  for (let i = 1; i < plan.anchors.length; i++) {
    const a = plan.anchors[i - 1]!;
    const b = plan.anchors[i]!;
    if (time <= a.time && time >= b.time) {
      const t = a.time === b.time ? 0 : (a.time - time) / (a.time - b.time);
      return a.depth + (b.depth - a.depth) * t;
    }
  }
  return null;
}
