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
  if (months < 1) {
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
    return days < 7 ? `${Math.max(1, days)}일` : `${Math.floor(days / 7)}주`;
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years}년`, rest && `${rest}개월`].filter(Boolean).join(" ");
}

export const GROUPS = ["한식", "중식", "일식", "양식", "카페", "주점", "기타"] as const;
export type Group = (typeof GROUPS)[number];

const GROUP_WORDS: [Group, RegExp][] = [
  ["주점", /호프|통닭|대포집|소주방/],
  ["카페", /커피|까페|카페|다방|찻집/],
  ["중식", /중국/],
  ["일식", /일식/],
  ["양식", /경양식|패스트푸드/],
  ["한식", /한식|분식|김밥|횟집/],
];

// 인허가 기록의 업종 표기 25가지를 7가지로 정리
export const groupOf = (kind: string | null): Group =>
  GROUP_WORDS.find(([, words]) => kind && words.test(kind))?.[0] ?? "기타";

// 파 내려가며 만나는 순서
export const newestFirst = <T extends Pick<Find, "permitId" | "closedOn">>(finds: readonly T[]): T[] =>
  finds.toSorted((a, b) => b.closedOn.localeCompare(a.closedOn) || a.permitId.localeCompare(b.permitId));
