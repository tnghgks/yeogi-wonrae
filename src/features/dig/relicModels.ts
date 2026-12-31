import {
  BoxGeometry,
  type BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  type Texture,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasOf } from "@/features/signs/paint";
import { shaded } from "./models";
import type { AgedKind, FossilKind } from "./relics";
import { toTexture } from "./textures";

const SOIL = new Color("#7d6b58");
const BONE = "#cfc2a8";
const HALF = Math.PI / 2;

// 흙이 묻어 바랜 색
const dusty = (color: string, dust = 0.4) => new Color(color).lerp(SOIL, dust);

type Kit = {
  add: (geometry: BufferGeometry, material: MeshStandardMaterial, x?: number, y?: number, z?: number) => Object3D;
  paint: (color: string, options?: MeshStandardMaterialParameters) => MeshStandardMaterial;
  gloss: (color: string, options?: MeshStandardMaterialParameters) => MeshStandardMaterial;
  drawn: (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, dust?: number) => MeshStandardMaterial;
};

const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r);
const disc = (r: number, d: number, sides = 40) => new CylinderGeometry(r, r, d, sides).rotateX(HALF);

const BUILD: Record<AgedKind | FossilKind, (kit: Kit) => void> = {
  smartphone({ add, paint, gloss, drawn }) {
    add(box(0.34, 0.64, 0.05, 0.024), paint("#c9cdd2", { metalness: 0.5, roughness: 0.4 }));
    add(new PlaneGeometry(0.29, 0.57), gloss("#0b0d11"), 0, 0, 0.0265);
    const cracks = drawn(232, 456, (c) => {
      c.strokeStyle = "rgba(235,240,245,.75)";
      c.lineWidth = 1.4;
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.moveTo(176, 330);
        for (let k = 1; k < 6; k++) {
          c.lineTo(176 + Math.cos(i * 0.7) * k * 62 + Math.sin(k * i) * 12, 330 + Math.sin(i * 0.7) * k * 62);
        }
        c.stroke();
      }
    });
    cracks.transparent = true;
    add(new PlaneGeometry(0.29, 0.57), cracks, 0, 0, 0.028).castShadow = false;
  },
  cup({ add, paint }) {
    add(new CylinderGeometry(0.17, 0.125, 0.42, 36), paint("#efe9dd"));
    add(new CylinderGeometry(0.1665, 0.143, 0.2, 36), paint("#9a6f45"), 0, 0.005);
    add(new CylinderGeometry(0.17, 0.182, 0.045, 36), paint("#f7f4ee", { roughness: 0.5 }), 0, 0.225);
    add(new CylinderGeometry(0.13, 0.15, 0.03, 36), paint("#f7f4ee", { roughness: 0.5 }), 0, 0.255);
  },
  flipPhone({ add, paint, gloss }) {
    const shell = paint("#a9b0b8", { metalness: 0.45, roughness: 0.4 });
    add(box(0.3, 0.33, 0.07, 0.03), shell, 0, -0.17);
    const keys = paint("#e6e9ec", { roughness: 0.5 });
    for (let i = 0; i < 12; i++) {
      add(box(0.07, 0.04, 0.02, 0.009), keys, ((i % 3) - 1) * 0.085, -0.12 - Math.floor(i / 3) * 0.052, 0.036);
    }
    add(new TorusGeometry(0.035, 0.011, 8, 24), keys, 0, -0.055, 0.037);
    add(new CylinderGeometry(0.04, 0.04, 0.26, 20).rotateZ(HALF), shell, 0, 0.01, 0.01);
    const top = box(0.3, 0.34, 0.055, 0.026).translate(0, 0.19, 0).rotateX(0.32);
    add(top, shell, 0, 0.01, 0.01);
    add(new PlaneGeometry(0.21, 0.23).translate(0, 0.19, 0.029).rotateX(0.32), gloss("#3a5a78"), 0, 0.01, 0.01);
  },
  mp3({ add, paint, gloss }) {
    add(new CapsuleGeometry(0.105, 0.36, 8, 24).rotateZ(HALF), paint("#c4452f", { roughness: 0.35 }));
    add(box(0.24, 0.1, 0.04, 0.015), gloss("#9fd0e0"), -0.07, 0, 0.09);
    add(disc(0.05, 0.03), paint("#e5e2da", { metalness: 0.4, roughness: 0.35 }), 0.16, 0, 0.1);
    const cord = new CatmullRomCurve3(
      [[-0.28, 0, 0], [-0.4, 0.12, 0.05], [-0.3, 0.26, 0.04], [-0.08, 0.2, 0.06], [0.08, 0.3, 0.03]].map(
        ([x, y, z]) => new Vector3(x, y, z),
      ),
    );
    add(new TubeGeometry(cord, 40, 0.01, 6), paint("#ece8df"));
    add(new SphereGeometry(0.035, 16, 12), paint("#ece8df"), 0.09, 0.3, 0.03);
  },
  disc({ add, paint, drawn }) {
    const face = drawn(256, 256, (c) => {
      const g = c.createConicGradient(0.4, 128, 128);
      ["#d9dde0", "#f0c9d2", "#cfe6c6", "#c3d8f2", "#e9edf0", "#d9dde0", "#f3dcb4", "#c9e3ec", "#d8cdf0", "#d9dde0"].forEach(
        (color, i, all) => g.addColorStop(i / (all.length - 1), color),
      );
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }, 0.12);
    face.metalness = 0.35;
    face.roughness = 0.2;
    face.side = DoubleSide;
    add(new RingGeometry(0.09, 0.32, 64), face);
    add(new RingGeometry(0.045, 0.092, 40), paint("#cfd6d8", { roughness: 0.2, side: DoubleSide }));
  },
  pager({ add, paint, gloss }) {
    add(box(0.48, 0.3, 0.11, 0.035), paint("#2b2d31", { roughness: 0.45 }));
    add(box(0.34, 0.1, 0.02, 0.008), gloss("#a9bd83"), 0, 0.055, 0.052);
    const button = paint("#8b8f94", { roughness: 0.5 });
    add(box(0.09, 0.05, 0.03, 0.012), button, -0.12, -0.07, 0.05);
    add(box(0.09, 0.05, 0.03, 0.012), button, 0, -0.07, 0.05);
    add(disc(0.03, 0.03, 24), paint("#b5402f"), 0.13, -0.07, 0.05);
  },
  cassette({ add, paint, drawn }) {
    add(box(0.58, 0.37, 0.07, 0.018), paint("#3a3734", { roughness: 0.5 }));
    const label = drawn(400, 210, (c) => {
      c.fillStyle = "#efe6d0";
      c.fillRect(0, 0, 400, 210);
      ["#c8452f", "#e0a23a", "#3f7f78"].forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(0, 128 + i * 22, 400, 16);
      });
      c.fillStyle = "#8d8674";
      c.fillRect(28, 34, 344, 3);
      c.fillStyle = "#2a2725";
      c.beginPath();
      c.roundRect(80, 58, 240, 60, 30);
      c.fill();
    });
    add(new PlaneGeometry(0.5, 0.262), label, 0, 0.025, 0.0365);
    for (const x of [-0.09, 0.09]) {
      add(new TorusGeometry(0.026, 0.009, 8, 24), paint("#f1ede4"), x, 0.046, 0.038);
    }
    add(box(0.34, 0.06, 0.016, 0.006), paint("#4a4642"), 0, -0.15, 0.036);
  },
  phoneCard({ add, paint, drawn }) {
    add(box(0.54, 0.34, 0.016, 0.007), paint("#e8e2d2"));
    const face = drawn(432, 272, (c) => {
      const g = c.createLinearGradient(0, 0, 432, 272);
      g.addColorStop(0, "#2d6f9f");
      g.addColorStop(1, "#7fb7a4");
      c.fillStyle = g;
      c.fillRect(0, 0, 432, 272);
      c.fillStyle = "#f3ead2";
      c.beginPath();
      c.arc(320, 96, 46, 0, 7);
      c.fill();
      c.fillStyle = "#24566f";
      c.beginPath();
      c.moveTo(0, 214);
      c.lineTo(110, 120);
      c.lineTo(196, 196);
      c.lineTo(270, 146);
      c.lineTo(432, 232);
      c.lineTo(432, 272);
      c.lineTo(0, 272);
      c.fill();
    });
    add(new PlaneGeometry(0.52, 0.32), face, 0, 0, 0.0088);
  },
  briquette({ add, paint, drawn }) {
    add(disc(0.31, 0.36, 48), paint("#33302e", { roughness: 1 }));
    const face = drawn(320, 320, (c) => {
      c.fillStyle = "#4a4643";
      c.fillRect(0, 0, 320, 320);
      const holes: [number, number][] = [[160, 160]];
      for (const [count, r] of [[6, 58], [12, 112]] as const) {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (count === 12 ? 0.26 : 0);
          holes.push([160 + Math.cos(a) * r, 160 + Math.sin(a) * r]);
        }
      }
      for (const [x, y] of holes) {
        c.fillStyle = "#0d0b0a";
        c.beginPath();
        c.arc(x, y, 16, 0, 7);
        c.fill();
        c.strokeStyle = "rgba(255,245,230,.16)";
        c.lineWidth = 3;
        c.stroke();
      }
    });
    add(new CircleGeometry(0.308, 48), face, 0, 0, 0.182);
  },
  bottle({ add, gloss, paint }) {
    const side = [[0, -0.34], [0.12, -0.34], [0.135, -0.31], [0.135, 0.02], [0.12, 0.1], [0.055, 0.2], [0.048, 0.32], [0.06, 0.325], [0.06, 0.355], [0, 0.355]];
    const glass = gloss("#3d7450", { transparent: true, opacity: 0.88 });
    add(new LatheGeometry(side.map(([x, y]) => new Vector2(x, y)), 40), glass);
    add(new CylinderGeometry(0.1365, 0.1365, 0.17, 40, 1, true, -1.2, 2.4), paint("#e9dfc6"), 0, -0.13);
  },
  lunchbox({ add, paint, gloss }) {
    const tin = gloss("#d8b04e", { metalness: 0.75, roughness: 0.32 });
    add(box(0.66, 0.44, 0.2, 0.07), tin);
    add(box(0.69, 0.47, 0.05, 0.022), tin, 0, 0, 0.09);
    add(box(0.5, 0.29, 0.014, 0.006), gloss("#e2bd60", { metalness: 0.75, roughness: 0.28 }), 0, 0, 0.115);
    add(box(0.12, 0.05, 0.05, 0.015), paint("#b9b3a4", { metalness: 0.6, roughness: 0.4 }), 0, -0.235, 0.05);
  },
  rubberShoe({ add, paint }) {
    // 위가 트이고 코가 들린 신발 모양
    const shoe = new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 1.18, Math.PI - 1.18);
    const p = shoe.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const toe = Math.max(0, x) ** 3;
      const arch = 1 - 0.16 * Math.exp(-((x + 0.1) ** 2) * 9);
      p.setXYZ(i, x * 0.36 + toe * 0.04, Math.max(-0.1, y * 0.17) + toe * 0.1, z * 0.135 * arch * (1 - toe * 0.35));
    }
    shoe.computeVertexNormals();
    add(shoe.rotateX(0.95), paint("#efece4", { roughness: 0.45, side: DoubleSide }));
  },
  ammonite({ add, paint }) {
    const rings = 260;
    const sides = 14;
    const curl = new CylinderGeometry(1, 1, 1, sides, rings, true);
    const p = curl.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const row = Math.floor(i / (sides + 1));
      const t = row / rings;
      const angle = t * Math.PI * 6.4;
      const grow = Math.exp(t * 2.35) / Math.exp(2.35);
      const r = 0.62 * grow;
      const thick = 0.215 * grow * (1 + Math.max(0, Math.sin(t * 190)) * 0.13);
      const around = ((i % (sides + 1)) / sides) * Math.PI * 2;
      const out = r + Math.cos(around) * thick;
      p.setXYZ(i, Math.cos(angle) * out, Math.sin(angle) * out, Math.sin(around) * thick * 0.9);
    }
    curl.computeVertexNormals();
    add(curl, paint("#c0a987", { roughness: 0.75, side: DoubleSide }));
  },
  shell({ add, paint }) {
    const plane = new PlaneGeometry(1, 1, 110, 14);
    const p = plane.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5;
      const v = p.getY(i) + 0.5;
      const angle = 0.3 + u * (Math.PI - 0.6);
      const rib = Math.abs(Math.sin(u * Math.PI * 11));
      const r = 0.42 * v * (1 + rib * 0.05);
      p.setXYZ(i, Math.cos(angle) * r, Math.sin(angle) * r - 0.2, Math.sin(v * Math.PI * 0.8) * 0.13 + rib * 0.03 * v);
    }
    plane.computeVertexNormals();
    add(plane, paint("#d6c4a6", { roughness: 0.7, side: DoubleSide }));
    add(box(0.2, 0.08, 0.08, 0.03), paint("#c9b696"), 0, -0.19, 0.02);
  },
  pottery({ add, drawn }) {
    // 빗살무늬가 있는 토기 조각
    const clay = drawn(512, 256, (c) => {
      c.fillStyle = "#b07a50";
      c.fillRect(0, 0, 512, 256);
      c.strokeStyle = "rgba(70,38,20,.75)";
      c.lineWidth = 4;
      for (let row = 0; row < 7; row++) {
        for (let x = -30; x < 540; x += 15) {
          c.beginPath();
          c.moveTo(x, 18 + row * 34);
          c.lineTo(x + (row % 2 ? -20 : 20), 44 + row * 34);
          c.stroke();
        }
      }
    }, 0.12);
    clay.side = DoubleSide;
    const wall = [[0.05, -0.42], [0.2, -0.3], [0.34, -0.08], [0.41, 0.16], [0.43, 0.3], [0.46, 0.33]];
    add(new LatheGeometry(wall.map(([x, y]) => new Vector2(x, y)), 40, -1.05, 2.1), clay, 0, 0, -0.14);
  },
  skeleton({ add, paint }) {
    const bones: BufferGeometry[] = [];
    const place = new Object3D();
    const put = (geometry: BufferGeometry, at: Vector3, turn = 0, scale: [number, number, number] = [1, 1, 1]) => {
      place.position.copy(at);
      place.rotation.set(0, 0, turn);
      place.scale.set(...scale);
      place.updateMatrix();
      bones.push(geometry.applyMatrix4(place.matrix));
    };
    const limb = (from: Vector3, to: Vector3, r: number) => {
      const long = from.distanceTo(to);
      const turn = Math.atan2(to.y - from.y, to.x - from.x) - HALF;
      put(new CylinderGeometry(r * 0.7, r * 0.7, long, 10), from.clone().lerp(to, 0.5), turn);
      for (const end of [from, to]) put(new SphereGeometry(r * 1.25, 12, 10), end);
    };
    const v = (x: number, y: number) => new Vector3(x, y, 0);
    const spine = new CatmullRomCurve3([v(-1.5, -0.12), v(-1, 0.14), v(-0.35, 0.3), v(0.3, 0.26), v(0.72, 0.42), v(1.02, 0.6)]);
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const at = spine.getPoint(t);
      const along = spine.getTangent(t);
      const r = 0.018 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.034;
      put(new SphereGeometry(r, 10, 8), at, Math.atan2(along.y, along.x), [0.8, 1.15, 1]);
      if (t > 0.2) put(new BoxGeometry(0.016, r * 2.2, 0.02), at.clone().add(v(0, r * 1.5)), -0.25);
    }
    for (let i = 0; i < 8; i++) {
      const at = spine.getPoint(0.46 + i * 0.036);
      const r = 0.15 + Math.sin(((i + 1) / 9) * Math.PI) * 0.09;
      put(new TorusGeometry(r, 0.014, 7, 18, Math.PI * 0.86).rotateZ(-HALF * 0.86), at.clone().add(v(-0.05, -r)), -0.1);
    }
    limb(v(-0.32, 0.2), v(-0.12, -0.16), 0.036);
    limb(v(-0.12, -0.16), v(-0.34, -0.46), 0.028);
    limb(v(-0.34, -0.46), v(-0.18, -0.54), 0.02);
    limb(v(0.5, 0.18), v(0.6, -0.02), 0.022);
    limb(v(0.6, -0.02), v(0.74, -0.1), 0.017);
    put(new SphereGeometry(0.125, 20, 14), v(1.12, 0.66), 0.1, [1.15, 0.85, 0.8]);
    put(new ConeGeometry(0.085, 0.3, 14), v(1.32, 0.63), -HALF - 0.05, [1, 1, 0.8]);
    put(new CapsuleGeometry(0.024, 0.3, 4, 8), v(1.28, 0.53), HALF - 0.22);
    add(mergeGeometries(bones)!, paint(BONE, { roughness: 0.8 }));
    add(new SphereGeometry(0.03, 12, 10), paint("#3a3029"), 1.15, 0.69, 0.085);
  },
};

export function relicModel(kind: AgedKind | FossilKind, shineMap: Texture): Group {
  const group = new Group();
  const paint: Kit["paint"] = (color, options) =>
    new MeshStandardMaterial({ color: dusty(color), roughness: 0.85, envMap: shineMap, envMapIntensity: 0.25, ...options });
  BUILD[kind]({
    paint,
    gloss: (color, options) =>
      paint(color, { color: dusty(color, 0.14), roughness: 0.14, envMapIntensity: 0.25, ...options }),
    drawn(w, h, draw, dust) {
      const [el, c] = canvasOf(w, h);
      draw(c);
      return paint("#ffffff", { color: dusty("#ffffff", dust ?? 0.3), map: toTexture(el) });
    },
    add(geometry, material, x = 0, y = 0, z = 0) {
      const mesh = shaded(geometry, material);
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    },
  });
  return group;
}
