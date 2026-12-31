import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Fonts } from "@/features/signs/fonts";
import type { Random } from "@/lib/random";
import { shopSignTexture } from "./textures";

// 땅 조각의 크기. 가운데 앞쪽을 파 내려감
export const LAND = { side: 3.1, back: -2.3, front: 2.1, hole: 1.3, wall: 0.1 };
export const SOIL_WIDTH = 6.4;

export function shaded<G extends BufferGeometry, M extends Material>(geometry: G, material: M) {
  const m = new Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// 벽이 서로 이어지도록 위치에서 바로 UV 계산
export function soilBlock(
  [x0, x1]: [number, number],
  [z0, z1]: [number, number],
  depth: number,
) {
  const geo = new BoxGeometry(x1 - x0, depth, z1 - z0);
  geo.translate((x0 + x1) / 2, -depth / 2, (z0 + z1) / 2);
  const p = geo.getAttribute("position");
  const n = geo.getAttribute("normal");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5;
    const top = Math.abs(n.getY(i)) > 0.5;
    const u = side ? p.getX(i) + (LAND.front - p.getZ(i)) * Math.sign(n.getX(i)) : p.getX(i);
    const v = top ? 1 - (0.1 - p.getZ(i) * 0.02) / depth : 1 + p.getY(i) / depth;
    uv.setXY(i, u / SOIL_WIDTH + 0.5, v);
  }
  return geo;
}

export function building(name: string, rand: Random, fonts: Fonts) {
  const g = new Group();
  const plaster = new MeshStandardMaterial({ color: "#fbfaf7", roughness: 0.95 });
  const recess = new MeshStandardMaterial({ color: "#c9c5bc", roughness: 1 });
  const glow = new MeshStandardMaterial({
    color: "#d8cbb2",
    emissive: "#ffcf8a",
    emissiveIntensity: 0.55,
    roughness: 0.7,
  });
  const add = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
    const m = shaded(geometry, material);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const box = (size: [number, number, number], material: Material, x: number, y: number, z: number, r = 0.025) =>
    add(new RoundedBoxGeometry(...size, 3, r), material, x, y, z);

  const floors = 1 + Math.floor(rand() * 3);
  const w = 3.3 + rand() * 0.9;
  const d = 1.75;
  const gable = floors < 3 && rand() > 0.55;
  const z = LAND.back + 0.2 + d / 2;
  const front = z + d / 2;
  const height = 1.42 + (floors - 1) * 1.05;

  // 1층은 앞면을 비워 깊이감 확보
  box([w, height - 1.12, d], plaster, 0, 1.12 + (height - 1.12) / 2, z);
  for (const side of [-1, 1]) box([0.16, 1.16, d], plaster, side * (w / 2 - 0.08), 0.58, z);
  box([w - 0.2, 1.14, d - 0.34], plaster, 0, 0.57, z - 0.17);

  const flip = rand() > 0.5 ? 1 : -1;
  const doorW = 0.62;
  const shopW = w - 0.32;
  const doorX = flip * (shopW / 2 - doorW / 2 - 0.06);
  const glassW = shopW - doorW - 0.3;
  const glassX = -flip * (shopW / 2 - glassW / 2 - 0.06);
  box([doorW, 0.98, 0.05], glow, doorX, 0.5, front - 0.33, 0.01);
  box([0.035, 0.3, 0.05], plaster, doorX - flip * 0.2, 0.52, front - 0.29, 0.01);
  box([glassW, 0.68, 0.05], glow, glassX, 0.67, front - 0.33, 0.01);
  box([glassW + 0.08, 0.05, 0.14], plaster, glassX, 0.3, front - 0.27, 0.015);
  for (const t of [1 / 3, 2 / 3]) {
    box([0.035, 0.7, 0.07], plaster, glassX + glassW * (t - 0.5), 0.67, front - 0.31, 0.01);
  }

  for (let f = 1; f < floors; f++) {
    const y = 1.42 + (f - 0.45) * 1.05;
    for (const col of [-1, 0, 1]) {
      const x = (col * (w - 0.5)) / 3;
      box([0.62, 0.56, 0.05], recess, x, y, front - 0.012, 0.01);
      box([0.72, 0.045, 0.11], plaster, x, y - 0.3, front + 0.03, 0.012);
      box([0.03, 0.56, 0.05], plaster, x, y, front + 0.008, 0.008);
    }
  }

  if (gable) {
    const roof = new Shape();
    roof.moveTo(-w / 2 - 0.12, 0);
    roof.lineTo(0, 0.78);
    roof.lineTo(w / 2 + 0.12, 0);
    roof.closePath();
    const bevel = { bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 };
    add(new ExtrudeGeometry(roof, { depth: d + 0.14, ...bevel }), plaster, 0, height, z - d / 2 - 0.07);
  } else {
    box([w + 0.1, 0.09, d + 0.1], plaster, 0, height + 0.03, z);
    box([w - 0.14, 0.012, d - 0.14], recess, 0, height + 0.08, z, 0.004);
    box([0.9, 0.5, 0.75], plaster, -flip * (w / 2 - 0.75), height + 0.32, z - 0.25);
  }

  const signW = Math.min(w - 0.4, 3);
  box([signW, 0.34, 0.09], plaster, 0, 1.29, front + 0.05, 0.02);
  const letters = new MeshStandardMaterial({ map: shopSignTexture(name, fonts), transparent: true, roughness: 1 });
  add(new PlaneGeometry(signW, (signW * 150) / 1024), letters, 0, 1.29, front + 0.098).castShadow = false;
  return g;
}

export function tree(rand: Random) {
  const g = new Group();
  const material = new MeshStandardMaterial({ color: "#eeece6", roughness: 1 });
  const trunk = shaded(new CylinderGeometry(0.035, 0.05, 0.9, 10), material);
  trunk.position.y = 0.45;
  const crown = shaded(new SphereGeometry(0.42, 40, 32), material);
  crown.scale.set(1, 1.2, 1);
  crown.position.y = 1.2;
  g.add(trunk, crown);
  g.scale.setScalar(0.9 + rand() * 0.25);
  return g;
}
