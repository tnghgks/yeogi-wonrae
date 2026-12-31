import type { Find } from "./schema";

const KINDS: Record<string, string> = {
  "places-dining": "맛집",
  "places-dining-korean": "한식",
  "places-dining-western": "양식",
  "places-dining-japanese": "일식",
  "places-dining-chinese": "중식",
  "places-cafes": "카페",
};

export const kindOf = (questionSlug: string) => KINDS[questionSlug.split("--")[0]!] ?? "맛집";

export const questionUrl = (questionSlug: string) => `https://www.genrank.com/ko-kr/q/${questionSlug}`;

export const RELATIONS: Record<Find["relation"], string> = {
  before: "이 주소에 먼저 있던 가게",
  neighbor: "같은 건물에 있던 가게",
};

export function koreanDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

// 화면에 짧게 쓰는 측정 주
export const weekLabel = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일 주`;

export const yearOf = (iso: string) => Number(iso.slice(0, 4));

export function periodOf({ openedOn, closedOn }: Pick<Find, "openedOn" | "closedOn">): string {
  const [from, to] = [yearOf(openedOn), yearOf(closedOn)];
  return from === to ? `${from}` : `${from}~${to}`;
}

export function duration(from: string, to: string): string {
  const [y1, m1, d1] = from.split("-").map(Number) as [number, number, number];
  const [y2, m2, d2] = to.split("-").map(Number) as [number, number, number];
  const months = (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
  if (months < 1) return "한 달 미만";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years}년`, rest && `${rest}개월`].filter(Boolean).join(" ");
}
