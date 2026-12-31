import { seeded } from "@/lib/random";
import { groupOf, yearOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";

const TIMES: Record<number, string> = { 2: "두", 3: "세", 4: "네" };
const YEAR_MS = 365.25 * 86_400_000;

const NONE = [
  "흙 맛집이었네요. 옛 간판은 없어요",
  "공룡은 만났는데 간판은 못 만났어요",
  "여기 묻힌 건 제 삽질뿐이에요",
  "땅이 끝까지 시치미를 떼네요",
  "파도 파도 흙뿐, 과거 참 깨끗하네요",
  "오늘의 발굴 성과는 신선한 흙 한 삽",
  "땅속 메뉴판은 텅 비어 있어요",
  "두더지도 고개를 저었어요. 간판은 없대요",
  "팔 운동 하나는 제대로 했어요",
  "아무도 밟지 않은 첫눈 같은 땅이에요",
  "땅이 입을 꾹 다물었어요",
  "보물 지도를 거꾸로 들었나 봐요",
];
const ONE = [
  "보물찾기 성공. 딱 하나 숨어 있었어요",
  "땅이 오래 품고 있던 이름이에요",
  "삽 끝에 걸린 이름 하나, 월척이에요",
  "땅속에 딱 한 장 남은 명함이에요",
  "외동 간판이에요. 반갑게 맞아 주세요",
];
const TWO = [
  "옛 간판 두 개, 땅속이 세트 메뉴예요",
  "땅속에 사이좋은 짝꿍이 있었네요",
  "하나 파면 하나 더, 땅이 인심이 좋아요",
];
const THREE = [
  "삼단 도시락처럼 차곡차곡 쌓였어요",
  "옛 간판 세 개, 땅속이 삼합이에요",
  "파면 팔수록 나오는 화수분 같은 땅이에요",
];
const FOUR = [
  "간판이 층층이, 잘 찐 시루떡 같아요",
  "땅속이 먹자골목이었네요",
  "네 겹 페이스트리처럼 켜켜이 쌓였어요",
  "김밥 속처럼 꽉 찬 땅이에요",
  "이 정도면 땅이 아니라 메뉴판이에요",
  "땅 한 삽에 추억이 곱빼기예요",
  "팔수록 배고파지는 땅이에요",
  "간판 부자 땅이에요. 삽이 신났어요",
];

// 기록으로 확인되는 사실에만 비유를 얹음. 폐업 이유나 가게에 대한 평가는 쓰지 않음
export function verdictLines({ finds }: Pick<Shop, "finds">): string[] {
  const count = finds.length;
  if (count === 0) return NONE;

  const lines = [...(count === 1 ? ONE : count === 2 ? TWO : count === 3 ? THREE : FOUR)];
  const longest = Math.max(...finds.map((f) => (Date.parse(f.closedOn) - Date.parse(f.openedOn)) / YEAR_MS));
  const oldest = Math.min(...finds.map((f) => yearOf(f.openedOn)));
  const relations = new Set(finds.map((f) => f.relation));
  const kinds = finds
    .toSorted((a, b) => a.openedOn.localeCompare(b.openedOn))
    .map((f) => groupOf(f.kind))
    .filter((g) => g !== "기타");
  const [first, last] = [kinds[0], kinds.at(-1)];

  if (count === 1 && relations.has("before")) {
    lines.push("이 자리의 전생을 찾았어요", "선배님이 계셨네요. 인사드리고 가요");
  }
  if (!relations.has("before")) {
    lines.push(
      count === 1 ? "같은 주소를 쓰던 룸메이트가 있었네요" : "한 지붕 아래 옹기종기 모여 있었네요",
      "알고 보니 한 지붕 이웃이었어요",
    );
  }
  if (longest >= 20) {
    lines.push(`강산이 ${TIMES[Math.floor(longest / 10)] ?? "여러"} 번 바뀌는 동안 불을 밝힌 간판이 있어요`);
    lines.push("꼬마 손님이 사장님이 되고도 남을 세월이에요");
  } else if (longest >= 10) {
    lines.push("10년 넘게 익은 묵은지 같은 간판이 있어요");
  } else if (count === 1 && longest < 1.5) {
    lines.push("벚꽃처럼 잠깐 피었던 이름이에요", "짧은 만남도 땅은 다 기억하네요");
  }
  if (oldest < 1990) {
    lines.push(`삽이 타임머신이었네요. ${Math.floor(oldest / 10) * 10}년대에 도착했어요`);
    lines.push("연탄 때던 시절까지 내려왔어요");
  } else if (oldest < 2000) {
    lines.push("삐삐 치던 시절까지 내려왔어요");
  } else if (oldest < 2010) {
    lines.push("폴더폰 열고 닫던 시절까지 내려왔어요");
  }
  if (kinds.length === count && count > 1 && first === last && new Set(kinds).size === 1) {
    lines.push(`땅속까지 한 우물, ${first} 외길이에요`);
    if (first === "카페") lines.push("커피 향이 땅속까지 배어 있어요");
    if (first === "한식") lines.push("땅속에서 밥 짓는 냄새가 나는 것 같아요");
  }
  if (first !== last) lines.push(`${first}부터 ${last}까지, 땅속이 코스 요리예요`);
  return lines;
}

// 같은 가게는 늘 같은 멘트
export function verdictOf(shop: Pick<Shop, "slug" | "finds">): string {
  const lines = verdictLines(shop);
  return lines[Math.floor(seeded(`${shop.slug}/멘트`)() * lines.length)]!;
}

export function summaryOf({ finds }: Pick<Shop, "finds">): string {
  if (finds.length === 0) return "옛 음식점 기록은 없어요";
  const from = Math.min(...finds.map((f) => yearOf(f.openedOn)));
  const to = Math.max(...finds.map((f) => yearOf(f.closedOn)));
  const what = finds.length === 1 ? finds[0]!.name : `옛 간판 ${finds.length}개`;
  return `${what}, ${from === to ? from : `${from}~${to}`}`;
}
