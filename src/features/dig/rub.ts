const COLS = 10;
const ROWS = 4;
const DONE = 0.6;

// 간판을 칸으로 나눠 문지른 비율 계산. 좌표는 0~1
export function createRub() {
  const cells = new Set<number>();
  return {
    at(u: number, v: number): boolean {
      const col = Math.floor(u * COLS);
      const row = Math.floor(v * ROWS);
      for (let c = col - 1; c <= col + 1; c++) {
        for (let r = row - 1; r <= row + 1; r++) {
          if (c >= 0 && c < COLS && r >= 0 && r < ROWS) cells.add(r * COLS + c);
        }
      }
      return cells.size >= COLS * ROWS * DONE;
    },
    get progress() {
      return Math.min(1, cells.size / (COLS * ROWS * DONE));
    },
  };
}
