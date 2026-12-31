export type Era = "painted" | "flex" | "minimal";

export function eraOf(openedOn: string): Era {
  if (openedOn < "1995") return "painted";
  return openedOn < "2013" ? "flex" : "minimal";
}

// 화면, 3D, 공유 이미지가 함께 쓰는 간판 색
export const ERAS: Record<Era, { background: string; ink: string; edge: string }> = {
  painted: { background: "#efe3c6", ink: "#a92a1c", edge: "#8c8674" },
  flex: { background: "#154a93", ink: "#ffd23d", edge: "#a7abae" },
  minimal: { background: "#f6f5f2", ink: "#1a1816", edge: "#3a3835" },
};
