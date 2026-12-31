import { duration } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";

const PYEONG = 3.3058;

// 업종을 알려 주지 못하는 표기는 뺌. 뷔페식은 옛 기록에서 치킨집, 호프, 분식집에 두루 쓰임
const VAGUE = new Set(["기타", "기타 휴게음식점", "일반조리판매", "출장조리", "뷔페식"]);
const WORDS: Record<string, string> = {
  중국식: "중식",
  까페: "카페",
  "호프/통닭": "호프·통닭",
  "통닭(치킨)": "치킨",
  "김밥(도시락)": "김밥·도시락",
  "정종/대포집/소주방": "대포집·소주방",
  "외국음식전문점(인도,태국등)": "외국 음식",
};

function withRo(word: string): string {
  const tail = (word.charCodeAt(word.length - 1) - 0xac00) % 28;
  return `${word}${tail === 0 || tail === 8 ? "로" : "으로"}`;
}

export function careerOf({ kind, openedOn, closedOn }: Pick<Find, "kind" | "openedOn" | "closedOn">): string {
  const as = kind && !VAGUE.has(kind) ? `${withRo(WORDS[kind] ?? kind)} ` : "";
  return `${as}${duration(openedOn, closedOn)}${as ? "" : " 동안"} 영업했어요`;
}

export function placeOf({ relation, floor, area }: Pick<Find, "relation" | "floor" | "area">): string {
  const spot = `${relation === "before" ? "이 주소" : "같은 건물"}${floor ? ` ${floor}` : ""}`;
  // 1평이 안 되는 면적은 잘못 적힌 값으로 봄
  const size = area && area >= PYEONG ? `약 ${Math.round(area / PYEONG)}평 ` : "";
  return `${spot}에 ${relation === "before" ? "먼저 " : ""}있던 ${size}가게`;
}
