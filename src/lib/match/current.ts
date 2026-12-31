import { addressKey } from "./address";
import { cleanName } from "./name";
import type { Permit } from "./permit";

export type MatchResult =
  | { status: "confirmed"; permit: Permit }
  | { status: "review"; reason: string; candidates: Permit[] }
  | { status: "none" };

const keyOf = (p: Permit) => addressKey(p.jibun, p.road);

export function findCurrent(name: string, permits: Permit[]): MatchResult {
  const target = cleanName(name);
  if (!target.base) return { status: "none" };

  const open = permits
    .filter((p) => p.status === "open")
    .map((permit) => ({ permit, ...cleanName(permit.name) }))
    .filter((p) => p.base);

  const named = open.filter((p) => p.base === target.base || p.full === target.full);
  if (named.length > 0) {
    const sameBranch = named.filter((p) => target.branch && p.branch === target.branch);
    const same = sameBranch.length > 0 ? sameBranch : named;
    const candidates = same.map((p) => p.permit);
    const review = (reason: string): MatchResult => ({ status: "review", reason, candidates });
    const keys = new Set(candidates.map(keyOf));
    if (keys.size > 1) return review("후보 주소가 둘 이상");
    if (keys.has(null)) return review("주소 해석 불가");
    if (same.some((p) => p.full !== target.full && p.branch && target.branch && p.branch !== target.branch)) {
      return review("지점명이 다름");
    }
    if (!same.some((p) => p.full === target.full)) {
      if (!target.branch && same.some((p) => /\d호점$/.test(p.branch ?? ""))) return review("다른 호점일 수 있음");
      const rivals = open.filter((p) => p.base !== target.base && p.base.startsWith(target.base));
      if (rivals.some((p) => !keys.has(keyOf(p.permit)))) {
        candidates.push(...rivals.map((p) => p.permit));
        return review("비슷한 상호가 다른 주소에 있음");
      }
    }
    const dated = candidates.filter((p) => p.openedOn);
    if (dated.length === 0) return review("인허가일 없음");
    // 같은 주소에 허가가 여럿이면 가장 이른 허가를 개업 시점으로 사용
    dated.sort((a, b) => a.openedOn!.localeCompare(b.openedOn!));
    return { status: "confirmed", permit: dated[0]! };
  }

  const partial = open.filter(({ base }) => {
    const [short, long] = base.length < target.base.length ? [base, target.base] : [target.base, base];
    return short.length >= 2 && long.includes(short);
  });
  if (partial.length === 0) return { status: "none" };
  return {
    status: "review",
    reason: partial.length === 1 ? "상호 일부만 일치" : "상호 일부만 일치하는 후보가 둘 이상",
    candidates: partial.map((p) => p.permit),
  };
}
