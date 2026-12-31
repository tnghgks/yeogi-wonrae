import { cleanName } from "../match/name";
import type { Pick } from "../shops/schema";
import { pickQuote } from "./quote";
import type { Results } from "./schema";

const NOT_SHOPS = new Set(
  [
    "테이블링",
    "캐치테이블",
    "네이버",
    "네이버 지도",
    "네이버 플레이스",
    "네이버 예약",
    "카카오맵",
    "카카오톡",
    "구글",
    "구글 맵",
    "구글 지도",
    "인스타그램",
    "유튜브",
    "망고플레이트",
    "다이닝코드",
    "식신",
    "트립어드바이저",
    "블루리본",
    "블루리본 서베이",
    "미쉐린",
    "미쉐린 가이드",
    "배달의민족",
    "쿠팡이츠",
    "요기요",
  ].map((n) => cleanName(n).base),
);

export const isShopName = (name: string) => {
  const { base } = cleanName(name);
  return base !== "" && !NOT_SHOPS.has(base);
};

export type Recommended = { name: string; picks: Pick[] };

type Mention = { name: string; branch: string | null; model: string; text: string; result: Results };

export function collectShops(results: Results[]): { shops: Recommended[]; excluded: string[] } {
  const byBase = new Map<string, Mention[]>();
  const excluded = new Set<string>();

  for (const result of results) {
    const modelNames = new Map(result.models.map((m) => [m.model_id, m.name]));
    for (const response of result.responses) {
      if (response.status !== "ok") continue;
      for (const { name } of response.entities ?? []) {
        if (!isShopName(name)) {
          excluded.add(name);
          continue;
        }
        const { base, branch } = cleanName(name);
        const mention = {
          name,
          branch,
          model: modelNames.get(response.model_id) ?? response.model_id,
          text: response.response_text ?? "",
          result,
        };
        byBase.set(base, [...(byBase.get(base) ?? []), mention]);
      }
    }
  }

  const shops = [...byBase.values()].flatMap((mentions) => {
    const branches = new Set(mentions.flatMap((m) => m.branch ?? []));
    // 지점이 둘 이상이면 서로 다른 가게로 분리
    const groups = branches.size > 1 ? Map.groupBy(mentions, (m) => m.branch).values() : [mentions];
    return [...groups].map((group) => ({ name: commonName(group), picks: toPicks(group) }));
  });
  return { shops, excluded: [...excluded].sort() };
}

function commonName(mentions: Mention[]): string {
  const counts = new Map<string, number>();
  for (const { name } of mentions) counts.set(name, (counts.get(name) ?? 0) + 1);
  // 지점명이 하나라도 있으면 대조에 쓰도록 지점명 있는 표기 우선
  const branched = new Set(mentions.filter((m) => m.branch).map((m) => m.name));
  const pool = branched.size > 0 ? [...counts].filter(([n]) => branched.has(n)) : [...counts];
  return pool.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
}

function toPicks(mentions: Mention[]): Pick[] {
  return [...Map.groupBy(mentions, (m) => m.result.question.slug)]
    .map(([questionSlug, all]) => {
      const weekStart = all.map((m) => m.result.week_start).sort().at(-1)!;
      const latest = all.filter((m) => m.result.week_start === weekStart);
      let quote: Pick["quote"] = null;
      for (const m of latest) {
        const text = pickQuote(m.text, m.name);
        if (text) {
          quote = { model: m.model, text };
          break;
        }
      }
      return {
        questionSlug,
        question: latest[0]!.result.question.text,
        weekStart,
        models: [...new Set(latest.map((m) => m.model))].sort(),
        quote,
      };
    })
    .sort((a, b) => a.questionSlug.localeCompare(b.questionSlug));
}
