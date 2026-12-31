import { type Random, seeded } from "@/lib/random";
import { type Design, LINE_HEIGHT, type SignSpec, STYLES } from "./design";
import type { Fonts } from "./fonts";

type Ctx = CanvasRenderingContext2D;
type Board = {
  c: Ctx;
  spec: SignSpec;
  fonts: Fonts;
  rand: Random;
  // 3D 단위 1의 픽셀 수
  u: number;
  w: number;
  h: number;
  em: number;
};

const TAU = Math.PI * 2;

export function canvasOf(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.round(width));
  el.height = Math.max(1, Math.round(height));
  return [el, el.getContext("2d")!] as const;
}

const boardOf = (c: Ctx, spec: SignSpec, fonts: Fonts, u: number): Board => ({
  c,
  spec,
  fonts,
  u,
  rand: seeded(spec.id),
  w: spec.w * u,
  h: spec.h * u,
  em: spec.em * u,
});

function outline({ c, spec, w, h, u }: Board, inset = 0) {
  c.beginPath();
  c.roundRect(inset, inset, w - inset * 2, h - inset * 2, Math.max(0, spec.round * u - inset));
}

function frame(b: Board, width: number, color: string) {
  const { c } = b;
  c.save();
  outline(b, width / 2);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
  outline(b, width);
  c.lineWidth = width * 0.16;
  c.strokeStyle = "rgba(0,0,0,.35)";
  c.stroke();
  c.restore();
}

function slope(b: Board, from: string, to: string) {
  const g = b.c.createLinearGradient(0, 0, 0, b.h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  b.c.fillStyle = g;
  b.c.fillRect(0, 0, b.w, b.h);
}

function grain(b: Board, count: number, color: (r: number) => string) {
  const { c, rand, w, h, u, spec } = b;
  c.save();
  if (spec.vertical) {
    c.translate(w, 0);
    c.rotate(Math.PI / 2);
  }
  const [length, across] = spec.vertical ? [h, w] : [w, h];
  const knot = { x: length * (0.15 + rand() * 0.7), y: across * (rand() > 0.5 ? 0.12 : 0.88), r: across * 0.22 };
  for (let i = 0; i < count; i++) {
    const y0 = rand() * across;
    const wave = rand() * TAU;
    c.strokeStyle = color(rand());
    c.lineWidth = u * (0.002 + rand() ** 3 * 0.014);
    c.beginPath();
    for (let x = 0; x <= length; x += length / 28) {
      const near = Math.exp(-(((x - knot.x) / (knot.r * 1.6)) ** 2));
      const away = (y0 > knot.y ? 1 : -1) * near * Math.max(0, knot.r - Math.abs(y0 - knot.y)) * 0.8;
      c.lineTo(x, y0 + Math.sin((x / length) * 5 + wave) * across * 0.012 + away);
    }
    c.stroke();
  }
  c.restore();
}

function nails(b: Board, inset: number, color: string) {
  const { c, w, h, u } = b;
  for (const x of [inset, w - inset]) {
    for (const y of [inset, h - inset]) {
      const r = u * 0.016;
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.35, color);
      g.addColorStop(1, "rgba(0,0,0,.55)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  }
}

const BOARDS: Record<Design, (b: Board) => void> = {
  tin(b) {
    const { c, w, h, u, rand, spec } = b;
    for (let i = 0; i < 14; i++) {
      const [x, y, r] = [rand() * w, rand() * h, (0.15 + rand() * 0.35) * u];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rand() > 0.5 ? "rgba(255,255,255,.10)" : "rgba(60,40,20,.09)");
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    c.strokeStyle = spec.look.ink;
    outline(b, u * 0.055);
    c.lineWidth = u * 0.018;
    c.stroke();
    outline(b, u * 0.083);
    c.lineWidth = u * 0.006;
    c.stroke();
  },
  plank(b) {
    grain(b, 130, (r) => (r > 0.35 ? "rgba(30,16,8,.24)" : "rgba(255,226,180,.10)"));
  },
  carved(b) {
    grain(b, 110, (r) => (r > 0.4 ? "rgba(70,38,14,.17)" : "rgba(255,236,200,.16)"));
    slope(b, "rgba(255,240,214,.14)", "rgba(40,20,8,.16)");
  },
  glass(b) {
    const { c, w, h, u, spec } = b;
    slope(b, "rgba(255,255,255,.35)", "rgba(110,130,125,.28)");
    c.save();
    c.fillStyle = "rgba(255,255,255,.20)";
    for (const [from, wide] of [[0.12, 0.13], [0.29, 0.035]] as const) {
      c.beginPath();
      c.moveTo(w * from + h * 0.45, 0);
      c.lineTo(w * (from + wide) + h * 0.45, 0);
      c.lineTo(w * (from + wide) - h * 0.1, h);
      c.lineTo(w * from - h * 0.1, h);
      c.fill();
    }
    c.restore();
    frame(b, u * 0.06, spec.look.edge);
  },
  flex(b) {
    const { c, w, h, u, spec } = b;
    // 안쪽 형광등이 비치는 자리
    for (const y of h > u * 0.75 ? [0.3, 0.7] : [0.5]) {
      const g = c.createLinearGradient(0, h * (y - 0.24), 0, h * (y + 0.24));
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,.14)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    const band = Math.min(h * 0.1, u * 0.07);
    c.fillStyle = spec.look.accent!;
    c.fillRect(0, h - band - u * 0.035, w, band);
    frame(b, u * 0.035, spec.look.edge);
  },
  channel(b) {
    const { c, w, h, u } = b;
    slope(b, "rgba(255,255,255,.10)", "rgba(0,0,0,.16)");
    const seam = 0.17 * u;
    for (let y = seam; y < h - seam * 0.3; y += seam) {
      c.fillStyle = "rgba(0,0,0,.20)";
      c.fillRect(0, y, w, u * 0.006);
      c.fillStyle = "rgba(255,255,255,.12)";
      c.fillRect(0, y + u * 0.006, w, u * 0.005);
    }
  },
  bubble(b) {
    const { c, w, h, u, spec } = b;
    const g = c.createRadialGradient(w / 2, h * 0.32, 0, w / 2, h * 0.45, Math.max(w, h) * 0.62);
    g.addColorStop(0, "rgba(255,255,255,.20)");
    g.addColorStop(1, "rgba(0,0,0,.16)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    outline(b, u * 0.05);
    c.lineWidth = u * 0.02;
    c.strokeStyle = spec.look.accent!;
    c.stroke();
  },
  panel(b) {
    slope(b, "rgba(255,255,255,.05)", "rgba(0,0,0,.06)");
    nails(b, b.u * 0.055, "#c9c6c0");
  },
  steel(b) {
    const { c, w, h, u, rand } = b;
    for (let i = 0; i < h / 1.5; i++) {
      c.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "0,0,0"},${rand() * 0.07})`;
      c.fillRect(0, rand() * h, w, 1 + rand() * 1.5);
    }
    slope(b, "rgba(255,255,255,.13)", "rgba(0,0,0,.20)");
    nails(b, u * 0.055, "#8d8881");
  },
  neon(b) {
    const { u, spec } = b;
    slope(b, "rgba(255,255,255,.07)", "rgba(0,0,0,.18)");
    frame(b, u * 0.02, spec.look.edge);
  },
};

type Draw = (text: string, x: number, y: number, size: number) => void;

function eachLine({ c, spec, fonts, w, h, em, u }: Board, draw: Draw) {
  const { font } = STYLES[spec.design];
  const weight = spec.design === "neon" ? 500 : font === "body" ? 700 : 400;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = c.lineCap = "round";
  const set = (size: number) => {
    c.font = `${weight} ${size}px ${fonts[font]}`;
  };
  if (spec.vertical) {
    const letters = [...spec.lines[0]!.text];
    set(em);
    letters.forEach((letter, i) => draw(letter, w / 2, h / 2 + (i - (letters.length - 1) / 2) * em * 1.06, em));
    return;
  }
  const total = spec.lines.reduce((sum, l) => sum + l.size * LINE_HEIGHT * em, 0);
  let y = (h - total) / 2;
  for (const { text, size } of spec.lines) {
    const line = size * LINE_HEIGHT * em;
    let px = size * em;
    set(px);
    // 어림한 너비보다 넓은 글꼴이면 줄여서 맞춤
    const fit = (w - Math.max(u * 0.16, em * 0.7)) / c.measureText(text).width;
    if (fit < 1) set((px *= fit));
    draw(text, w / 2, y + line / 2 + px * 0.04, px);
    y += line;
  }
}

const LETTERS: Record<Design, (b: Board) => void> = {
  tin(b) {
    const { c, spec } = b;
    eachLine(b, (text, x, y, size) => {
      c.fillStyle = "rgba(0,0,0,.22)";
      c.fillText(text, x + size * 0.028, y + size * 0.032);
      c.fillStyle = spec.look.ink;
      c.fillText(text, x, y);
    });
  },
  plank: engraved,
  carved: engraved,
  glass(b) {
    const { c, spec } = b;
    eachLine(b, (text, x, y, size) => {
      c.save();
      c.shadowColor = "rgba(20,30,28,.4)";
      c.shadowBlur = size * 0.07;
      c.shadowOffsetX = size * 0.05;
      c.shadowOffsetY = size * 0.07;
      c.fillStyle = spec.look.ink;
      c.fillText(text, x, y);
      c.restore();
    });
  },
  flex: flat,
  channel: raised,
  bubble: flat,
  panel: flat,
  steel: glowing,
  neon: glowing,
};

function flat(b: Board) {
  const { c, spec } = b;
  c.fillStyle = spec.look.ink;
  eachLine(b, (text, x, y) => c.fillText(text, x, y));
}

function engraved(b: Board) {
  const { c, spec } = b;
  eachLine(b, (text, x, y, size) => {
    c.fillStyle = "rgba(255,240,214,.35)";
    c.fillText(text, x + size * 0.014, y + size * 0.018);
    c.fillStyle = "rgba(20,10,4,.65)";
    c.fillText(text, x - size * 0.012, y - size * 0.016);
    c.fillStyle = spec.look.ink;
    c.fillText(text, x, y);
  });
}

function raised(b: Board) {
  const { c, spec } = b;
  eachLine(b, (text, x, y, size) => {
    c.save();
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = size * 0.12;
    c.shadowOffsetX = size * 0.06;
    c.shadowOffsetY = size * 0.1;
    c.fillStyle = spec.look.edge;
    for (let k = 4; k > 0; k--) {
      c.fillText(text, x + size * 0.006 * k, y + size * 0.009 * k);
      c.shadowColor = "transparent";
    }
    c.fillStyle = spec.look.ink;
    c.fillText(text, x, y);
    c.restore();
  });
}

function glowing(b: Board) {
  const { c, spec } = b;
  const tube = spec.design === "neon";
  eachLine(b, (text, x, y, size) => {
    c.save();
    c.shadowColor = spec.look.ink;
    c.fillStyle = spec.look.ink;
    for (const blur of tube ? [0.55, 0.22] : [0.3]) {
      c.shadowBlur = size * blur;
      c.fillText(text, x, y);
    }
    c.restore();
    if (tube) {
      c.fillStyle = "rgba(255,255,255,.55)";
      c.fillText(text, x, y);
    }
  });
}

const AGE: Record<Design, number> = {
  tin: 1, plank: 0.6, glass: 0.45,
  flex: 0.6, channel: 0.5, bubble: 0.4,
  panel: 0.3, steel: 0.2, neon: 0.15, carved: 0.35,
};

// 가장자리의 때와 작은 얼룩. 함석에는 녹과 흘러내린 자국
function weather(b: Board) {
  const { c, spec, rand, w, h, u } = b;
  const age = AGE[spec.design];
  c.save();
  outline(b);
  c.shadowColor = `rgba(52,34,18,${0.75 * age})`;
  c.shadowBlur = u * 0.12;
  c.lineWidth = u * 0.02;
  c.strokeStyle = `rgba(52,34,18,${0.35 * age})`;
  c.stroke();
  for (let i = 0; i < 70 * age * spec.w; i++) {
    c.shadowColor = "transparent";
    c.fillStyle = `rgba(74,50,30,${0.05 + rand() * 0.13})`;
    c.beginPath();
    c.ellipse(rand() * w, rand() * h, u * (0.002 + rand() ** 4 * 0.02), u * (0.002 + rand() ** 4 * 0.014), rand() * 3, 0, TAU);
    c.fill();
  }
  if (spec.design === "tin") {
    const inset = u * 0.035;
    for (const [x, y] of [[inset, inset], [w - inset, inset], [inset, h - inset], [w - inset, h - inset]] as const) {
      const run = u * (0.1 + rand() * 0.22);
      const streak = c.createLinearGradient(0, y, 0, y + run);
      streak.addColorStop(0, "rgba(122,62,28,.6)");
      streak.addColorStop(1, "rgba(122,62,28,0)");
      c.fillStyle = streak;
      c.fillRect(x - u * 0.008, y, u * 0.016, run);
    }
    for (let i = 0; i < 46; i++) {
      const along = rand();
      const deep = rand() ** 3 * u * 0.07;
      const [x, y] = rand() > 0.5 ? [along * w, rand() > 0.4 ? h - deep : deep] : [rand() > 0.5 ? w - deep : deep, along * h];
      c.fillStyle = `rgba(${108 + rand() * 40},${52 + rand() * 20},24,${0.25 + rand() * 0.45})`;
      c.beginPath();
      c.ellipse(x, y, u * (0.004 + rand() ** 2 * 0.03), u * (0.004 + rand() ** 2 * 0.02), rand() * 3, 0, TAU);
      c.fill();
    }
    nails(b, inset, "#8a7f6c");
  }
  c.restore();
}

// letters가 false면 따로 세우는 글자를 뺀 바탕만
export function paintSign(c: Ctx, spec: SignSpec, fonts: Fonts, u: number, letters = true) {
  const b = boardOf(c, spec, fonts, u);
  c.save();
  outline(b);
  c.clip();
  c.fillStyle = spec.look.face;
  c.fillRect(0, 0, b.w, b.h);
  BOARDS[spec.design](b);
  if (letters) LETTERS[spec.design](b);
  weather(b);
  c.restore();
}

// 세워 붙이는 글자. 색은 재질에서 입힘
export function paintLetters(c: Ctx, spec: SignSpec, fonts: Fonts, u: number) {
  c.fillStyle = "#fff";
  eachLine(boardOf(c, spec, fonts, u), (text, x, y) => c.fillText(text, x, y));
}

// 불이 켜졌을 때 빛나는 부분
export function paintLight(c: Ctx, spec: SignSpec, fonts: Fonts, u: number) {
  const b = boardOf(c, spec, fonts, u);
  c.fillStyle = "#000";
  c.fillRect(0, 0, b.w, b.h);
  if (spec.design === "steel" || spec.design === "neon") glowing(b);
  else paintSign(c, spec, fonts, u);
}

// 요철. 밝을수록 튀어나옴
export function paintRelief(c: Ctx, spec: SignSpec, fonts: Fonts, u: number) {
  const b = boardOf(c, spec, fonts, u);
  c.fillStyle = "#909090";
  c.fillRect(0, 0, b.w, b.h);
  if (spec.design === "plank" || spec.design === "carved") {
    grain(b, 130, (r) => (r > 0.4 ? "rgba(40,40,40,.4)" : "rgba(220,220,220,.25)"));
  }
  if (spec.design === "tin") {
    for (let i = 0; i < 9; i++) {
      const [x, y, r] = [b.rand() * b.w, b.rand() * b.h, (0.08 + b.rand() * 0.16) * u];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(30,30,30,.5)");
      g.addColorStop(1, "rgba(30,30,30,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, b.w, b.h);
    }
    return;
  }
  c.filter = `blur(${u * 0.004}px)`;
  c.fillStyle = "#000";
  eachLine(b, (text, x, y) => c.fillText(text, x, y));
  c.filter = "none";
}
