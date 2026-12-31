const COLS = 20;
const ROWS = 8;
const DONE = 0.62;

export const DIRT = { width: 660, height: 276, brush: 52 };

// 간판을 칸으로 나눠 닦은 비율 계산. 좌표는 왼쪽 위 기준 0~1
export function createRub() {
  const cells = new Set<number>();
  return (u: number, v: number): boolean => {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const dx = ((col + 0.5) / COLS - u) * DIRT.width;
        const dy = ((row + 0.5) / ROWS - v) * DIRT.height;
        if (dx * dx + dy * dy < DIRT.brush ** 2) cells.add(row * COLS + col);
      }
    }
    return cells.size > COLS * ROWS * DONE;
  };
}
