import type { Shop } from "@/lib/shops/schema";
import type { Decision } from "./build";

export function measure(shops: Shop[], decisions: Decision[]) {
  const total = decisions.length;
  const withFinds = shops.filter((s) => s.finds.length > 0).length;
  const before = shops.filter((s) => s.finds.some((f) => f.relation === "before")).length;
  const ratio = (n: number, d: number) => (d === 0 ? 0 : n / d);
  const percent = (n: number, d: number) => `${(ratio(n, d) * 100).toFixed(1)}% (${n}/${d})`;
  return [
    {
      label: "주소 확인 비율",
      value: percent(shops.length, total),
      goal: "60% 이상",
      pass: ratio(shops.length, total) >= 0.6,
    },
    {
      label: "옛 가게가 하나 이상인 비율",
      value: percent(withFinds, shops.length),
      goal: "40% 이상",
      pass: ratio(withFinds, shops.length) >= 0.4,
    },
    { label: "먼저 있던 가게가 있는 곳", value: `${before}곳`, goal: "15곳 이상", pass: before >= 15 },
  ];
}
