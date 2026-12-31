import type { Random } from "@/lib/random";
import { type DigPlan, yearAt } from "./layout";

export type AgedKind =
  | "smartphone" | "cup"
  | "flipPhone" | "mp3" | "disc"
  | "pager" | "cassette" | "phoneCard"
  | "briquette" | "bottle" | "lunchbox" | "rubberShoe";
export type FossilKind = "ammonite" | "shell" | "pottery" | "skeleton";

// 많이 쓰이던 시대. 위에서부터 처음 맞는 줄 사용
export const AGES: { from: number; kinds: AgedKind[] }[] = [
  { from: 2010, kinds: ["smartphone", "cup"] },
  { from: 2000, kinds: ["flipPhone", "mp3", "disc"] },
  { from: 1990, kinds: ["pager", "cassette", "phoneCard"] },
  { from: 0, kinds: ["briquette", "bottle", "lunchbox", "rubberShoe"] },
];

export type Relic = { kind: AgedKind; depth: number; spot: "left" | "right" | "back"; x: number; turn: number };

const FIRST = 3.1;
const SPOTS = ["back", "right", "back", "left"] as const;

// 깊이가 가리키는 연도에 맞는 물건만 묻음
export function placeRelics(plan: DigPlan, rand: Random): Relic[] {
  const relics: Relic[] = [];
  const signAt = (depth: number) => plan.stops.some((s) => depth > s.depth - 1.8 && depth < s.depth + 0.2);
  const offset = Math.floor(rand() * 4);
  for (let depth = FIRST; depth < plan.bottom - 0.4; depth += 1.7 + rand() * 0.8) {
    const { kinds } = AGES.find((a) => yearAt(plan, depth) >= a.from)!;
    const recent = relics.slice(1 - kinds.length).map((r) => r.kind);
    const fresh = kinds.filter((k) => !recent.includes(k));
    let spot: Relic["spot"] = SPOTS[(relics.length + offset) % 4]!;
    if (spot === "back" && signAt(depth)) spot = rand() > 0.5 ? "left" : "right";
    relics.push({
      kind: fresh[Math.floor(rand() * fresh.length)]!,
      depth,
      spot,
      x: spot === "back" ? (rand() - 0.5) * 1.4 : (spot === "left" ? -1 : 1) * (1.6 + rand() * 0.12),
      turn: (rand() - 0.5) * 1.3,
    });
  }
  return relics;
}
