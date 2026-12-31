import { type Random, seeded } from "@/lib/random";
import { type Group, groupOf, newestFirst } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";

export type Design =
  | "tin" | "plank" | "glass"
  | "flex" | "channel" | "bubble"
  | "panel" | "steel" | "neon" | "carved";
export type FontName = "title" | "cut" | "brush" | "serif" | "body";
export type Look = { face: string; ink: string; edge: string; accent?: string };

type Style = {
  font: FontName;
  // 글자 크기를 1로 본 여백
  pad: [number, number];
  // 불이 들어오는 간판의 밝기
  lit: number;
  looks: Look[];
};

// 화면, 3D, 공유 이미지가 함께 쓰는 간판 모양
export const STYLES: Record<Design, Style> = {
  // 페인트 함석
  tin: {
    font: "brush",
    pad: [0.85, 0.5],
    lit: 0,
    looks: [
      { face: "#efe3c6", ink: "#a92a1c", edge: "#8c8674" },
      { face: "#2f6b80", ink: "#f6ecd4", edge: "#27505f" },
      { face: "#e6c052", ink: "#2a211a", edge: "#97803a" },
      { face: "#e9e5d8", ink: "#1f4b8f", edge: "#8d8c84" },
    ],
  },
  // 나무판
  plank: {
    font: "serif",
    pad: [0.7, 0.45],
    lit: 0,
    looks: [
      { face: "#5d3f28", ink: "#f3e3bd", edge: "#3d2919" },
      { face: "#b48855", ink: "#20160f", edge: "#7d5a36" },
    ],
  },
  // 유리문 시트지
  glass: {
    font: "cut",
    pad: [0.95, 0.62],
    lit: 0,
    looks: [
      { face: "#cfd8d2", ink: "#b8261c", edge: "#6e4f33" },
      { face: "#d3dadb", ink: "#1d4c94", edge: "#9a9d9c" },
      { face: "#d2dad0", ink: "#1f6b46", edge: "#7b5a3a" },
    ],
  },
  // 플렉스
  flex: {
    font: "title",
    pad: [0.6, 0.42],
    lit: 0.34,
    looks: [
      { face: "#154a93", ink: "#ffd23d", edge: "#a7abae", accent: "#d8332a" },
      { face: "#c0271e", ink: "#fff6e0", edge: "#a7abae", accent: "#f3c52e" },
      { face: "#f0c12c", ink: "#a81f18", edge: "#a7abae", accent: "#2a2320" },
      { face: "#1f6b3f", ink: "#fff6e0", edge: "#a7abae", accent: "#f3c52e" },
    ],
  },
  // 입체 채널 글자
  channel: {
    font: "cut",
    pad: [0.75, 0.5],
    lit: 0,
    looks: [
      { face: "#e4e0d6", ink: "#cf2f24", edge: "#7f1a14" },
      { face: "#2b2d31", ink: "#ffb52e", edge: "#9a6412" },
      { face: "#4a3527", ink: "#f6eedd", edge: "#a2947c" },
      { face: "#e4e0d6", ink: "#1f6644", edge: "#103a27" },
    ],
  },
  // 둥근 아크릴
  bubble: {
    font: "brush",
    pad: [0.95, 0.5],
    lit: 0.24,
    looks: [
      { face: "#5a3620", ink: "#f8ead0", edge: "#3b2314", accent: "#e9c99a" },
      { face: "#c9302a", ink: "#fff8ee", edge: "#8d1f1a", accent: "#ffd9a8" },
      { face: "#f5efe0", ink: "#1f6b46", edge: "#1f6b46", accent: "#1f6b46" },
      { face: "#df7c22", ink: "#fff8ea", edge: "#9d5312", accent: "#ffe2b0" },
    ],
  },
  // 흰 판에 작은 글씨
  panel: {
    font: "body",
    pad: [1.5, 1],
    lit: 0,
    looks: [
      { face: "#f6f5f2", ink: "#1a1816", edge: "#b9b6af" },
      { face: "#2c2a28", ink: "#f1eee7", edge: "#1b1a18" },
      { face: "#dcd5c6", ink: "#3b332a", edge: "#a39b8b" },
    ],
  },
  // 글자를 뚫은 금속판
  steel: {
    font: "body",
    pad: [0.95, 0.65],
    lit: 0.95,
    looks: [
      { face: "#55514d", ink: "#ffdf9e", edge: "#2e2b29" },
      { face: "#6e4c33", ink: "#ffe6b8", edge: "#3f2a1b" },
      { face: "#363b42", ink: "#f7f1e2", edge: "#1e2126" },
    ],
  },
  // 네온
  neon: {
    font: "body",
    pad: [0.95, 0.68],
    lit: 1.2,
    looks: [
      { face: "#201b20", ink: "#ff6a8d", edge: "#0f0d0f" },
      { face: "#17221f", ink: "#86efcb", edge: "#0b110f" },
      { face: "#211a14", ink: "#ffc26b", edge: "#100c09" },
    ],
  },
  // 나무 각인
  carved: {
    font: "serif",
    pad: [0.95, 0.58],
    lit: 0,
    looks: [
      { face: "#c9a06c", ink: "#3a2213", edge: "#94703f" },
      { face: "#7b5434", ink: "#f6e6c6", edge: "#4c321d" },
    ],
  },
};

type Preference = Record<Group, Design[]>;

// 시대로 후보를 좁히고 업종으로 순서를 정함
const PAINTED: Preference = {
  한식: ["plank", "tin", "glass"],
  중식: ["tin", "glass", "plank"],
  일식: ["plank", "glass", "tin"],
  양식: ["glass", "tin", "plank"],
  카페: ["glass", "tin", "plank"],
  주점: ["tin", "glass", "plank"],
  기타: ["tin", "glass", "plank"],
};
const LIGHTBOX: Preference = {
  한식: ["flex", "channel", "bubble"],
  중식: ["channel", "flex", "bubble"],
  일식: ["channel", "bubble", "flex"],
  양식: ["bubble", "channel", "flex"],
  카페: ["bubble", "channel", "flex"],
  주점: ["flex", "bubble", "channel"],
  기타: ["flex", "bubble", "channel"],
};
const MODERN: Preference = {
  한식: ["carved", "steel", "panel", "neon"],
  중식: ["neon", "steel", "carved", "panel"],
  일식: ["carved", "panel", "neon", "steel"],
  양식: ["steel", "panel", "neon", "carved"],
  카페: ["panel", "neon", "carved", "steel"],
  주점: ["neon", "steel", "carved", "panel"],
  기타: ["steel", "panel", "carved", "neon"],
};

function designOf(find: Pick<Find, "openedOn" | "kind">, rand: Random, previous: Design | null): Design {
  const era = find.openedOn < "1995" ? PAINTED : find.openedOn < "2013" ? LIGHTBOX : MODERN;
  const order = era[groupOf(find.kind)];
  const pick = rand();
  const first = pick < 0.6 ? 0 : pick < 0.85 ? 1 : 2;
  const design = order[first]!;
  return design === previous ? order[(first + 1) % order.length]! : design;
}

export type SignLine = { text: string; size: number };
export type SignSpec = {
  id: string;
  design: Design;
  look: Look;
  lines: SignLine[];
  vertical: boolean;
  // 3D 단위의 크기. 화면에서는 비율로 사용
  w: number;
  h: number;
  em: number;
  // 모서리 둥글기
  round: number;
};

export const LINE_HEIGHT = 1.16;
const MAX_W = 2.3;
const MAX_H = 1.2;
const MAX_EM = 0.46;
const MAX_TALL = 1.6;

// 글꼴 없이 어림한 글자 너비
export const widthOf = (text: string) =>
  [...text].reduce((sum, c) => sum + (/[\u1100-\uffdc]/.test(c) ? 0.94 : c === " " ? 0.28 : /[A-Z0-9&]/.test(c) ? 0.64 : 0.52), 0);

// 괄호, 쉼표, 띄어쓰기에서만 줄을 나눔. 글자는 바꾸지 않음
export function linesOf(name: string): SignLine[] {
  const whole = [{ text: name, size: 1 }];
  if (widthOf(name) <= 6.2) return whole;
  const bracket = widthOf(name.split("(")[1] ?? "") > 2 ? name.indexOf("(") : -1;
  let cut = bracket > 0 ? bracket : name.indexOf(", ") + 1 || -1;
  if (cut < 0) {
    const longest = (i: number) => Math.max(widthOf(name.slice(0, i)), widthOf(name.slice(i)));
    const spaces = [...name.matchAll(/ /g)].map((m) => m.index);
    cut = spaces.toSorted((a, b) => longest(a) - longest(b))[0] ?? -1;
  }
  if (cut < 0) return whole;
  const [first, second] = [name.slice(0, cut).trim(), name.slice(cut).trim()];
  const most = bracket > 0 || /점$/.test(second) ? 0.68 : 1;
  const size = Math.min(most, Math.max(0.52, widthOf(first) / widthOf(second)));
  return [{ text: first, size: 1 }, { text: second, size }];
}

function shapeOf(design: Design, name: string): Pick<SignSpec, "lines" | "vertical" | "w" | "h" | "em" | "round"> {
  const [padX, padY] = STYLES[design].pad;
  const letters = [...name];
  if (design === "plank" && letters.length <= 6 && letters.every((c) => /[가-힣]/.test(c))) {
    const tall = letters.length * 1.06 + padY * 2 + 0.2;
    const em = Math.min(MAX_EM, MAX_TALL / tall);
    return { lines: [{ text: name, size: 1 }], vertical: true, w: em * 1.75, h: em * tall, em, round: 0.03 };
  }

  const lines = linesOf(name);
  const textW = Math.max(...lines.map((l) => widthOf(l.text) * l.size));
  const textH = lines.reduce((sum, l) => sum + l.size * LINE_HEIGHT, 0);
  if (design === "bubble" && textW <= 3.4) {
    const across = Math.hypot(textW, textH) + 0.7;
    const em = Math.min(MAX_EM, 1.3 / across);
    return { lines, vertical: false, w: em * across, h: em * across, em, round: (em * across) / 2 };
  }
  // 긴 이름은 여백을 줄여 글자를 키움
  const tight = Math.min(1, 6.5 / textW);
  const w = textW + padX * 2 * tight;
  const h = textH + padY * 2 * Math.max(0.7, tight);
  const em = Math.min(MAX_EM, MAX_W / w, MAX_H / h);
  return { lines, vertical: false, w: w * em, h: h * em, em, round: design === "bubble" ? (h * em) / 2 : 0.03 };
}

export type Signable = Pick<Find, "permitId" | "name" | "openedOn" | "closedOn" | "kind">;

// 한 자리에서 나온 간판 전체. 연달아 같은 모양이 나오지 않도록 함께 결정
export function signsOf(finds: readonly Signable[]): Map<string, SignSpec> {
  const signs = new Map<string, SignSpec>();
  let previous: Design | null = null;
  for (const find of newestFirst(finds)) {
    const rand = seeded(find.permitId);
    const design: Design = designOf(find, rand, previous);
    const { looks } = STYLES[design];
    const look = looks[Math.floor(rand() * looks.length)]!;
    signs.set(find.permitId, { id: find.permitId, design, look, ...shapeOf(design, find.name) });
    previous = design;
  }
  return signs;
}
