import {
  type Camera,
  Color,
  DodecahedronGeometry,
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  type Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";
import { canvasOf } from "@/features/signs/paint";
import { toTexture } from "./textures";

const { randFloat: between, randFloatSpread: around, clamp, lerp } = MathUtils;
const GRAVITY = 10;

type Bit = { life: number; size: number; at: Vector3; speed: Vector3; turn: Euler; spin: number };
export type Burst = {
  at: Vector3;
  // 흩어지는 범위
  spread: [number, number, number];
  chunks?: number;
  crumbs?: number;
  dust?: number;
  // 위로 튀는 힘
  up: number;
  // 옆으로 쏠리는 정도
  lean?: number;
  // 화면 앞으로 튀는 비율
  toward?: number;
};

// 큰 흙덩이, 잔흙, 먼지의 세 겹
export function createParticles(scene: Scene, edge: number) {
  const layer = (count: number, geometry: IcosahedronGeometry | DodecahedronGeometry, color: string) => {
    const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ color, roughness: 1, flatShading: true }), count);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    const bits = Array.from({ length: count }, (): Bit => ({
      life: 0,
      size: 0,
      at: new Vector3(),
      speed: new Vector3(),
      turn: new Euler(),
      spin: 0,
    }));
    return { mesh, bits };
  };
  // 모서리마다 다르게 깎아 돌멩이가 아닌 흙덩이처럼
  const lump = new DodecahedronGeometry(1, 0);
  const p = lump.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const cut = 0.86 + Math.sin(x * 5.1 + y * 3.7) * 0.15 + Math.sin(z * 4.3 - x * 2.9) * 0.15;
    p.setXYZ(i, x * cut, y * cut * 0.78, z * cut);
  }
  lump.computeVertexNormals();
  const chunks = layer(44, lump, "#7a6a59");
  const crumbs = layer(230, new IcosahedronGeometry(1, 0), "#6f6052");

  const [el, c] = canvasOf(96, 96);
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, "rgba(255,255,255,.55)");
  g.addColorStop(0.45, "rgba(255,255,255,.2)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  const puff = toTexture(el);
  const dust = Array.from({ length: 26 }, () => {
    const sprite = new Sprite(new SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, life: 0, size: 0, speed: new Vector3() };
  });
  const [bright, dim] = [new Color("#b9a68e"), new Color("#a08a70")];

  function throwBits(bits: Bit[], count: number, sizes: [number, number], b: Burst) {
    let left = count;
    for (const bit of bits) {
      if (left <= 0) return;
      if (bit.life > 0) continue;
      left--;
      const near = Math.random() < (b.toward ?? 0);
      bit.life = between(0.65, 1);
      bit.size = lerp(...sizes, Math.random() ** 2);
      bit.spin = around(16);
      bit.turn.set(Math.random() * 6, Math.random() * 6, 0);
      bit.at.copy(b.at).add(new Vector3(...b.spread.map((v) => around(v))));
      bit.speed.set(
        around(near ? 2.4 : 3.4) + (b.lean ?? 0) * between(0.6, 1.5),
        b.up * between(0.45, 1.25),
        near ? between(12, 24) : between(-0.3, 1.9),
      );
    }
  }

  const holder = new Object3D();
  return {
    burst(b: Burst) {
      throwBits(chunks.bits, b.chunks ?? 0, [0.05, 0.2], b);
      throwBits(crumbs.bits, b.crumbs ?? 0, [0.014, 0.06], b);
      let left = b.dust ?? 0;
      for (const d of dust) {
        if (left <= 0) break;
        if (d.life > 0) continue;
        left--;
        d.life = 1;
        d.size = between(1, 2.1);
        d.sprite.position.copy(b.at).add(new Vector3(around(b.spread[0]), 0.1, around(b.spread[2])));
        d.speed.set(around(1.1) + (b.lean ?? 0) * 0.4, between(0.3, 1), between(0.1, 0.6));
      }
    },
    // floorY는 파낸 바닥의 높이
    update(dt: number, floorY: number, dark: number, camera: Camera) {
      for (const { mesh, bits } of [chunks, crumbs]) {
        let shown = 0;
        for (const bit of bits) {
          if (bit.life <= 0) continue;
          bit.life -= dt;
          bit.speed.y -= GRAVITY * dt;
          bit.at.addScaledVector(bit.speed, dt);
          bit.turn.x += bit.spin * dt;
          bit.turn.z += bit.spin * 0.6 * dt;
          // 바닥에서는 한 번 튀고 멈춤. 화면 쪽으로 나온 흙은 계속 떨어짐
          if (bit.at.y < floorY + bit.size && bit.speed.y < 0 && bit.at.z < edge) {
            bit.at.y = floorY + bit.size;
            bit.speed.multiplyScalar(0.35);
            bit.speed.y *= bit.speed.y < -0.6 ? -1 : 0;
            bit.spin *= 0.3;
          }
          if (bit.life <= 0 || bit.at.distanceToSquared(camera.position) < 4) {
            bit.life = 0;
            continue;
          }
          holder.position.copy(bit.at);
          holder.rotation.copy(bit.turn);
          holder.scale.setScalar(bit.size * clamp(bit.life * 5, 0, 1));
          holder.updateMatrix();
          mesh.setMatrixAt(shown++, holder.matrix);
        }
        mesh.count = shown;
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (const d of dust) {
        d.life = Math.max(0, d.life - dt * 1.15);
        d.sprite.visible = d.life > 0;
        if (!d.sprite.visible) continue;
        d.sprite.position.addScaledVector(d.speed, dt);
        d.speed.multiplyScalar(1 - 2.2 * dt);
        d.sprite.scale.setScalar(d.size * (1.7 - d.life * 0.9));
        d.sprite.material.opacity = Math.sin(d.life * Math.PI) * 0.7;
        d.sprite.material.color.lerpColors(bright, dim, dark);
      }
    },
    busy: () => [...chunks.bits, ...crumbs.bits, ...dust].some((b) => b.life > 0),
  };
}
