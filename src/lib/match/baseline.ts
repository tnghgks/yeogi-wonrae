import { addressKey } from "./address";
import { findCurrent } from "./current";
import { findFormer } from "./finds";
import type { Permit } from "./permit";

// 2026-12-30 직접 조회한 기준값 (docs/PLAN.md 2장)
export const BASELINE = [
  {
    name: "능동미나리 성수점",
    address: "성수동2가 310-14",
    openedOn: "2023-10-27",
    finds: ["솥뚜껑오겹살 1979-03-07~2007-09-07 before"],
  },
  {
    name: "소문난성수감자탕",
    address: "성수동2가 315-100",
    openedOn: "1995-07-06",
    finds: [
      "사계절식당 1984-05-26~2013-04-01 neighbor",
      "이지더즈잇 2021-08-20~2024-01-31 neighbor",
    ],
  },
  {
    name: "할머니의 레시피",
    address: "성수동1가 668-108",
    openedOn: "2018-01-25",
    finds: [],
  },
];

export function checkBaseline(permits: Permit[], reviewed: Record<string, string | null> = {}) {
  return BASELINE.map((expected) => {
    const direct = permits.find((p) => p.id === reviewed[expected.name]);
    const match = direct
      ? { status: "confirmed" as const, permit: direct }
      : findCurrent(expected.name, permits);
    if (match.status !== "confirmed") {
      return { name: expected.name, ok: false, actual: match.status === "none" ? "후보 없음" : match.reason };
    }
    const { permit } = match;
    const { finds, hiddenFindCount } = findFormer(permit, permits);
    const describe = (address: string | null, openedOn: string | null, list: string[]) =>
      [address, openedOn, ...list.toSorted()].join(" / ");
    const actual = describe(
      addressKey(permit.jibun, permit.road),
      permit.openedOn,
      finds.map((f) => `${f.name} ${f.openedOn}~${f.closedOn} ${f.relation}`),
    );
    const ok =
      hiddenFindCount === 0 && actual === describe(expected.address, expected.openedOn, expected.finds);
    return { name: expected.name, ok, actual };
  });
}
