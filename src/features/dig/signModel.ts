import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { type Design, type SignSpec, STYLES } from "@/features/signs/design";
import type { Fonts } from "@/features/signs/fonts";
import { canvasOf, paintLetters, paintLight, paintRelief, paintSign } from "@/features/signs/paint";
import type { Random } from "@/lib/random";
import { dirtCanvas } from "./dirt";
import { shaded } from "./models";
import { toTexture } from "./textures";

type Body = {
  thick: number;
  rough: number;
  metal: number;
  shine: number;
  // 바탕에서 튀어나온 글자의 두께
  raised?: number;
  relief?: number;
};

const BODIES: Record<Design, Body> = {
  tin: { thick: 0.035, rough: 0.5, metal: 0.25, shine: 0.5, relief: 2 },
  plank: { thick: 0.11, rough: 0.85, metal: 0, shine: 0.15, relief: 4 },
  glass: { thick: 0.05, rough: 0.12, metal: 0, shine: 0.9 },
  flex: { thick: 0.24, rough: 0.35, metal: 0, shine: 0.45 },
  channel: { thick: 0.08, rough: 0.55, metal: 0.1, shine: 0.4, raised: 0.1 },
  bubble: { thick: 0.17, rough: 0.16, metal: 0, shine: 0.9 },
  panel: { thick: 0.045, rough: 0.6, metal: 0, shine: 0.3 },
  steel: { thick: 0.05, rough: 0.38, metal: 0.55, shine: 0.9, relief: 3 },
  neon: { thick: 0.07, rough: 0.25, metal: 0, shine: 0.7, raised: 0.05 },
  carved: { thick: 0.13, rough: 0.8, metal: 0, shine: 0.15, relief: 5 },
};

// 조명 아래에서 밝은 간판이 하얗게 날아가지 않도록 낮춤
const LAMP = 0.7;

function plate({ w, h, round }: SignSpec, grow = 0): Shape {
  const [x, y] = [w / 2 + grow, h / 2 + grow];
  const r = Math.min(round + grow, x, y);
  const s = new Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// 앞면 그림이 간판 크기에 꼭 맞도록 위치에서 UV 계산
function faceGeometry(spec: SignSpec) {
  const geo = new ShapeGeometry(plate(spec), 24);
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / spec.w + 0.5, p.getY(i) / spec.h + 0.5);
  return geo;
}

// 오래된 함석판처럼 살짝 우그러진 면
function dented(spec: SignSpec, rand: Random) {
  const geo = new PlaneGeometry(spec.w, spec.h, 36, 16);
  const p = geo.getAttribute("position");
  const [a, b] = [rand() * 6, rand() * 6];
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const corner = (Math.abs(x) / (spec.w / 2)) ** 8 * (Math.abs(y) / (spec.h / 2)) ** 8;
    p.setZ(i, Math.sin(x * 3.4 + a) * Math.cos(y * 4.2 + b) * 0.012 + corner * 0.03);
  }
  geo.computeVertexNormals();
  return geo;
}

export type SignModel = ReturnType<typeof signModel>;

export function signModel(spec: SignSpec, fonts: Fonts, shineMap: Texture, bump: Texture, rand: Random) {
  const { w, h, design, look } = spec;
  const { lit } = STYLES[design];
  const { thick, rough, metal, shine, raised: most = 0, relief = 0 } = BODIES[design];
  const raised = Math.min(most, spec.em * 0.3);
  const group = new Group();
  const px = Math.min(700, 1500 / Math.max(w, h));
  const draw = (paint: (c: CanvasRenderingContext2D) => void, color = true) => {
    const [el, c] = canvasOf(w * px, h * px);
    paint(c);
    return toTexture(el, color);
  };
  const env = { envMap: shineMap, envMapIntensity: shine };
  // 밝기를 함께 조절할 재질과 원래 색
  const tinted: { material: MeshStandardMaterial; base: Color }[] = [];
  const standard = (options: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const material = new MeshStandardMaterial(options);
    tinted.push({ material, base: material.color.clone() });
    return material;
  };

  const bevel = { bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 };
  const body = shaded(
    new ExtrudeGeometry(plate(spec), { depth: thick, ...bevel }),
    standard({ color: design === "channel" ? look.face : look.edge, roughness: 0.6, metalness: metal * 0.6, ...env }),
  );
  body.position.z = -thick - 0.014;
  group.add(body);

  const map = draw((c) => paintSign(c, spec, fonts, px, raised === 0));
  const face = shaded(
    design === "tin" ? dented(spec, rand) : faceGeometry(spec),
    standard({
      map,
      roughness: rough,
      metalness: metal,
      emissive: "#ffffff",
      emissiveIntensity: 0,
      emissiveMap: lit ? draw((c) => paintLight(c, spec, fonts, px)) : map,
      bumpMap: relief ? draw((c) => paintRelief(c, spec, fonts, px), false) : null,
      bumpScale: relief,
      ...env,
    }),
  );
  face.position.z = design === "tin" ? 0.014 : 0.002;
  group.add(face);

  let letters: MeshStandardMaterial | null = null;
  if (raised) {
    // 얇은 글자판을 겹쳐 두께를 만듦
    const layers = Math.max(3, Math.round(raised / 0.0085));
    letters = standard({
      map: draw((c) => paintLetters(c, spec, fonts, px)),
      alphaTest: 0.5,
      alphaToCoverage: true,
      roughness: 0.35,
      emissive: look.ink,
      emissiveIntensity: 0,
      ...env,
    });
    letters.emissiveMap = letters.map;
    const stack = new InstancedMesh(new PlaneGeometry(w, h), letters, layers);
    const [side, front] = [new Color(design === "neon" ? look.ink : look.edge), new Color(look.ink)];
    for (let i = 0; i < layers; i++) {
      const top = i === layers - 1;
      stack.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, 0.006 + (raised * (i + 1)) / layers));
      stack.setColorAt(i, top ? front : side);
    }
    stack.castShadow = stack.receiveShadow = true;
    stack.frustumCulled = false;
    group.add(stack);
  }

  if (design === "flex" || design === "glass") {
    const bar = design === "flex" ? 0.035 : 0.06;
    const rim = standard({ color: look.edge, roughness: 0.4, metalness: design === "flex" ? 0.7 : 0, ...env });
    for (const side of [-1, 1]) {
      const post = shaded(new RoundedBoxGeometry(bar, h + 0.03, 0.06, 2, 0.008), rim);
      post.position.set((side * (w - bar)) / 2, 0, 0.012);
      const rail = shaded(new RoundedBoxGeometry(w + 0.03, bar, 0.06, 2, 0.008), rim);
      rail.position.set(0, (side * (h - bar)) / 2, 0.012);
      group.add(post, rail);
    }
  }
  if (design === "tin" || design === "panel" || design === "steel") {
    const inset = design === "tin" ? 0.035 : 0.055;
    const metalHead = standard({ color: "#a59c8c", roughness: 0.35, metalness: 0.8, ...env });
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        const nail = shaded(new CylinderGeometry(0.016, 0.02, 0.016, 14), metalHead);
        nail.rotation.x = Math.PI / 2;
        nail.position.set(x * (w / 2 - inset), y * (h / 2 - inset), design === "tin" ? 0.045 : 0.01);
        group.add(nail);
      }
    }
  }

  // 불빛이 뒤쪽 흙에 번지는 모양
  let halo: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null;
  if (lit) {
    const [el, c] = canvasOf(128, 128);
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,.8)");
    g.addColorStop(0.5, "rgba(255,255,255,.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    halo = new Mesh(
      new PlaneGeometry(w * 1.7, h + w * 0.8),
      new MeshBasicMaterial({
        map: toTexture(el),
        color: design === "steel" || design === "neon" ? look.ink : look.face,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.z = -thick - 0.06;
    group.add(halo);
  }

  const front = Math.max(raised + 0.012, design === "tin" ? 0.055 : 0.05);
  const dirt = dirtCanvas(spec, rand);
  const dirtMap = toTexture(dirt.el);
  const lumps = new PlaneGeometry(w + 0.03, h + 0.03, 30, 14);
  const p = lumps.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, rand() ** 2 * 0.05);
  lumps.computeVertexNormals();
  const cover = new Mesh(
    lumps,
    new MeshStandardMaterial({ map: dirtMap, transparent: true, bumpMap: bump, bumpScale: 3, roughness: 1 }),
  );
  cover.position.z = front;
  cover.receiveShadow = true;
  group.add(cover);

  return {
    group,
    cover,
    wipe(u: number, v: number) {
      dirt.wipe(u, v);
      dirtMap.needsUpdate = true;
    },
    // on: 불빛, seen: 바닥에서 한눈에 볼 때의 밝기, dim: 벽에 걸렸을 때 어둡게
    shade(on: number, seen: number, dim: number) {
      face.material.emissiveIntensity = lit ? lit * on * (1 - dim * 0.92) : seen * 0.4;
      if (letters) letters.emissiveIntensity = design === "neon" ? on * 1.3 * (1 - dim * 0.92) : seen * 0.4;
      if (halo) halo.material.opacity = on * (1 - dim) * 0.4;
      for (const { material, base } of tinted) material.color.copy(base).multiplyScalar(LAMP * (1 - dim * 0.88));
    },
  };
}
