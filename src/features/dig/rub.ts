import type { SignSpec } from "@/features/signs/design";

// 간판과 같은 3D 단위
export const BRUSH = 0.175;
const CELL = 0.11;
const DONE = 0.62;

type Size = Pick<SignSpec, "w" | "h">;

// 간판을 칸으로 나눠 닦은 비율 계산. 좌표는 왼쪽 위 기준 0~1
export function createRub({ w, h }: Size) {
  const cols = Math.max(4, Math.round(w / CELL));
  const rows = Math.max(4, Math.round(h / CELL));
  const cells = new Set<number>();
  return (u: number, v: number): boolean => {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const dx = ((col + 0.5) / cols - u) * w;
        const dy = ((row + 0.5) / rows - v) * h;
        if (dx * dx + dy * dy < BRUSH ** 2) cells.add(row * cols + col);
      }
    }
    return cells.size > cols * rows * DONE;
  };
}
