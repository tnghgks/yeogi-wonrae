import type { Random } from "@/lib/random";
import type { SignSpec } from "@/features/signs/design";
import { canvasOf } from "@/features/signs/paint";
import { BRUSH } from "./rub";

const PX = 300;

export function dirtCanvas({ w: signW, h: signH, round }: Pick<SignSpec, "w" | "h" | "round">, rand: Random) {
  const [w, h] = [signW * PX, signH * PX];
  const [el, c] = canvasOf(w, h);
  c.save();
  c.beginPath();
  c.roundRect(0, 0, w, h, round * PX);
  c.clip();
  c.fillStyle = "#63554a";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2300 * signW * signH; i++) {
    c.fillStyle = `hsla(28,${11 + rand() * 9}%,${21 + rand() * 25}%,.5)`;
    c.beginPath();
    c.ellipse(rand() * w, rand() * h, 1 + rand() ** 3 * 14, 1 + rand() ** 3 * 10, rand() * 3, 0, 7);
    c.fill();
  }
  c.restore();
  return {
    el,
    wipe(u: number, v: number) {
      c.globalCompositeOperation = "destination-out";
      const brush = BRUSH * PX;
      for (let i = 0; i < 16; i++) {
        const angle = rand() * 6.28;
        const r = rand() * brush * 0.8;
        c.beginPath();
        c.arc(u * w + Math.cos(angle) * r, v * h + Math.sin(angle) * r, 12 + rand() * 20, 0, 7);
        c.fill();
      }
    },
  };
}
