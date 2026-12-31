import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { Fonts } from "@/features/signs/fonts";
import { canvasOf } from "@/features/signs/paint";
import type { Random } from "@/lib/random";

export function toTexture(el: HTMLCanvasElement, color = true) {
  const t = new CanvasTexture(el);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const TONES = [
  "#b9ac9a", "#a89986", "#998974", "#a59581", "#8a7965", "#7d6b58",
  "#8c7a66", "#70604f", "#655546", "#75634f", "#5a4b3e",
];

// 지층 단면. 한 번만 그리고 모든 벽이 같은 그림을 공유
export function soilTexture(depth: number, width: number, rand: Random) {
  const [w, h] = [1024, 4096];
  const px = h / depth;
  const ux = w / width;
  const [el, c] = canvasOf(w, h);
  const waves = Array.from({ length: 16 }, (_, k) => ({
    f: k + 1,
    phase: rand() * 6.28,
    size: (0.02 + rand() * 0.055) / (1 + k * 0.42),
  }));
  const edge = (x: number, y: number) =>
    y +
    waves.reduce((sum, { f, phase, size }) => {
      return sum + Math.sin((x / w) * 6.2832 * f + phase + y * 0.004 * (1 + f * 0.31)) * size;
    }, 0) * px;

  c.fillStyle = "#cbc1b1";
  c.fillRect(0, 0, w, h);
  for (let y = 0.16, i = 0; y < depth; i++) {
    c.fillStyle = TONES[i] ?? TONES[TONES.length - 1 - (i % 4)]!;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, edge(x, y * px) + (rand() - 0.5) * 5);
    c.lineTo(w, h);
    c.fill();
    c.strokeStyle = "rgba(40,28,18,.10)";
    c.lineWidth = 3;
    c.stroke();

    const stones = rand() > 0.45 ? 26 : 7;
    for (let s = 0; s < stones; s++) {
      const r = (0.018 + rand() ** 3 * 0.1) * ux;
      c.save();
      c.translate(rand() * w, (y + 0.12 + rand() * 0.34) * px);
      c.scale(1, (px / ux) * (0.6 + rand() * 0.3));
      c.rotate(rand() * 3);
      const light = 58 + rand() * 18;
      const g = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
      g.addColorStop(0, `hsl(34 ${6 + rand() * 7}% ${light + 6}%)`);
      g.addColorStop(1, `hsl(28 14% ${light - 24}%)`);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, r, r * (0.65 + rand() * 0.3), 0, 0, 7);
      c.fill();
      c.restore();
    }
    y += 0.55 + rand() * 1.05;
  }

  const [grain, gc] = canvasOf(256, 256);
  const data = gc.createImageData(256, 256);
  for (let k = 0; k < data.data.length; k += 4) {
    const v = rand() * 255;
    data.data.set([v, v, v, 34], k);
  }
  gc.putImageData(data, 0, 0);
  c.globalCompositeOperation = "overlay";
  c.fillStyle = c.createPattern(grain, "repeat")!;
  c.fillRect(0, 0, w, h);

  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "rgba(255,240,215,.10)");
  shade.addColorStop(1, "rgba(26,18,12,.36)");
  c.globalCompositeOperation = "source-over";
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);

  const t = toTexture(el);
  t.wrapS = RepeatWrapping;
  return t;
}

export function bumpTexture(rand: Random) {
  const size = 512;
  const [el, c] = canvasOf(size, size);
  c.fillStyle = "#808080";
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const r = 1 + rand() ** 4 * 16;
    const v = Math.floor(80 + rand() * 120);
    const [x, y] = [rand() * size, rand() * size];
    c.fillStyle = `rgba(${v},${v},${v},.34)`;
    for (const cx of [x - size, x, x + size]) {
      for (const cy of [y - size, y, y + size]) {
        if (cx < -20 || cx > size + 20 || cy < -20 || cy > size + 20) continue;
        c.beginPath();
        c.arc(cx, cy, r, 0, 7);
        c.fill();
      }
    }
  }
  const t = toTexture(el, false);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function shopSignTexture(name: string, fonts: Fonts) {
  const [el, c] = canvasOf(1024, 150);
  c.fillStyle = "#1a1816";
  c.textAlign = "center";
  c.textBaseline = "middle";
  let size = 92;
  do c.font = `700 ${size--}px ${fonts.body}`;
  while (c.measureText(name).width > 940);
  c.fillText(name, 512, 80);
  return toTexture(el);
}
