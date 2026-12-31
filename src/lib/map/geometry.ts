import type { Point } from "./project";
import type { Shape } from "./schema";

function crosses(ring: number[], [x, y]: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [ring[i]!, ring[i + 1]!, ring[j]!, ring[j + 1]!];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export const contains = (shape: Shape, point: Point) =>
  shape.some((rings) => rings.reduce((inside, ring) => (crosses(ring, point) ? !inside : inside), false));

// 겹친 핀을 서로 밀어내 최소 간격 확보
export function spread(points: Point[], gap: number, rounds = 40): Point[] {
  const moved = points.map(([x, y], i): Point => [x + Math.cos(i * 2.4) * gap * 0.01, y + Math.sin(i * 2.4) * gap * 0.01]);
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < moved.length; i++) {
      for (let j = i + 1; j < moved.length; j++) {
        const [a, b] = [moved[i]!, moved[j]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const distance = Math.hypot(dx, dy);
        if (distance >= gap || distance === 0) continue;
        const push = (gap - distance) / 2 / distance;
        moved[i] = [a[0] - dx * push, a[1] - dy * push];
        moved[j] = [b[0] + dx * push, b[1] + dy * push];
      }
    }
  }
  return moved;
}
