import type { Find, Shop } from "@/lib/shops/schema";

const PX_PER_YEAR = 9;
const MIN_GAP = 28;
const MAX_GAP = 190;

export type Layer =
  | { type: "opened"; date: string; gap: number; emptyYears: number }
  | { type: "find"; find: Find; gap: number; emptyYears: number };

const years = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (365.25 * 86_400_000);

// 위에서 아래로 갈수록 과거. 옛 가게는 폐업일 깊이에 배치
export function layoutStrata(
  shop: Pick<Shop, "openedOn" | "finds" | "hiddenFindCount">,
  today: string,
): Layer[] {
  const entries = [
    { date: shop.openedOn, since: shop.openedOn, find: null },
    ...shop.finds.map((find) => ({ date: find.closedOn, since: find.openedOn, find })),
  ].sort((a, b) => b.date.localeCompare(a.date) || Number(a.find !== null) - Number(b.find !== null));

  let above = today;
  let covered = shop.openedOn;
  return entries.map(({ date, since, find }) => {
    const gap = Math.round(Math.min(MAX_GAP, Math.max(MIN_GAP, years(date, above) * PX_PER_YEAR)));
    // 표시하지 못한 가게가 있으면 빈 기간으로 단정하지 않음
    const emptyYears = shop.hiddenFindCount > 0 ? 0 : Math.max(0, Math.floor(years(date, covered)));
    above = date;
    if (since < covered) covered = since;
    return find ? { type: "find", find, gap, emptyYears } : { type: "opened", date, gap, emptyYears };
  });
}

export type Era = "painted" | "flex" | "minimal";

export function eraOf(openedOn: string): Era {
  if (openedOn < "1995") return "painted";
  return openedOn < "2013" ? "flex" : "minimal";
}
