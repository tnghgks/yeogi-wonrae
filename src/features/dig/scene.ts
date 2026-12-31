import {
  Color,
  DirectionalLight,
  Euler,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  SpotLight,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ERAS, eraOf } from "@/features/signs/era";
import { activeIndex } from "./machine";
import { building, LAND, shaded, soilBlock, SOIL_WIDTH, tree } from "./models";
import { bumpTexture, dirtTexture, type Fonts, seeded, signTexture, soilTexture } from "./textures";
import type { DigViewProps } from "./types";

const { side: SIDE, back: BACK, front: FRONT, hole: HOLE, wall: WALL } = LAND;
const SIGN_W = 2.2;
const SIGN_H = 0.92;
const CRUMBS = 70;
const DAY = new Color("#e8e6e1");
const NIGHT = new Color("#17120f");
const MIN_QUALITY = 0.6;
const SETTLE_SECONDS = 4;
const HEAD_PX = 56;
const FOOT_PX = 240;

const { clamp, damp, lerp } = MathUtils;
const unit = (v: number) => clamp(v, 0, 1);
const ease = (t: number) => t * t * (3 - 2 * t);

type Options = Pick<DigViewProps, "shop" | "plan" | "store" | "reducedMotion"> & {
  fonts: Fonts;
  onSlow: () => void;
};

export type DigSceneHandle = ReturnType<typeof createScene>;

export function createScene(host: HTMLElement, { shop, plan, store, reducedMotion, fonts, onSlow }: Options) {
  const { stops, bottom } = plan;
  const rand = seeded(shop.slug);
  const depth = bottom + 3;

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.localClippingEnabled = true;
  host.append(renderer.domElement);

  const scene = new Scene();
  const background = DAY.clone();
  scene.background = background;
  const camera = new PerspectiveCamera(24, 1, 1, 120);

  const sky = new HemisphereLight("#ffffff", "#d9d2c8");
  const sun = new DirectionalLight("#fff6ea");
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
  const lamp = new SpotLight("#ffeeda", 0, 16, 0.5, 1, 1.1);
  scene.add(sky, sun, sun.target, lamp, lamp.target);

  // 땅
  const bump = bumpTexture(rand);
  bump.repeat.set(4, depth / 1.6);
  const soil = new MeshStandardMaterial({
    map: soilTexture(depth, SOIL_WIDTH, rand),
    bumpMap: bump,
    bumpScale: 2.2,
    roughness: 1,
  });
  const surface = new Plane(new Vector3(0, -1, 0), 0);
  const filled = soil.clone();
  filled.clippingPlanes = [surface];
  const fill = shaded(soilBlock([-HOLE - 0.012, HOLE + 0.012], [WALL, FRONT + 0.004], depth), filled);
  fill.castShadow = false;
  scene.add(
    shaded(soilBlock([-SIDE, SIDE], [BACK, WALL], depth), soil),
    shaded(soilBlock([-SIDE, -HOLE], [WALL, FRONT], depth), soil),
    shaded(soilBlock([HOLE, SIDE], [WALL, FRONT], depth), soil),
    fill,
  );

  // 보도
  const paving = new MeshStandardMaterial({ color: "#dedad2", roughness: 0.95 });
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    const m = shaded(new RoundedBoxGeometry(x1 - x0, 0.1, z1 - z0, 3, 0.02), paving);
    m.position.set((x0 + x1) / 2, 0.05, (z0 + z1) / 2);
    scene.add(m);
    return m;
  };
  const seam = 0.012;
  slab(-SIDE, SIDE, BACK, WALL);
  slab(-SIDE, -HOLE, WALL + seam, FRONT);
  slab(HOLE, SIDE, WALL + seam, FRONT);
  const lid = slab(-HOLE + seam, HOLE - seam, WALL + seam, FRONT);

  const look = seeded(`${shop.slug}/건물`);
  const house = building(shop.name, look, fonts);
  house.position.y = 0.1;
  const plant = tree(look);
  plant.position.set(look() > 0.5 ? 2.3 : -2.3, 0.1, 1.1);
  scene.add(house, plant);

  // 파낸 바닥
  const floorShape = new PlaneGeometry(HOLE * 2, FRONT - WALL, 30, 24);
  floorShape.rotateX(-Math.PI / 2);
  const floorPoints = floorShape.getAttribute("position");
  const lumps = Array.from({ length: floorPoints.count }, () => rand() * 0.07 + 0.03);
  const floor = new Mesh(
    floorShape,
    new MeshStandardMaterial({ color: "#77685a", bumpMap: bump, bumpScale: 3, roughness: 1, flatShading: true }),
  );
  floor.position.z = (WALL + FRONT) / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  function shapeFloor(phase: number) {
    lumps.forEach((lump, i) => {
      const heap = Math.sin(floorPoints.getX(i) * 2.1 + phase) * 0.05;
      floorPoints.setY(i, heap + Math.cos(floorPoints.getZ(i) * 2.7 - phase * 1.3) * 0.045 + lump);
    });
    floorPoints.needsUpdate = true;
    floorShape.computeVertexNormals();
  }
  shapeFloor(0);

  // 튀는 흙
  const crumbs = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({ color: "#6f6052", roughness: 1, flatShading: true }),
    CRUMBS,
  );
  crumbs.castShadow = true;
  crumbs.frustumCulled = false;
  scene.add(crumbs);
  const bits = Array.from({ length: CRUMBS }, () => ({
    life: 0,
    size: 0,
    at: new Vector3(),
    speed: new Vector3(),
    turn: new Euler(),
  }));
  const dummy = new Object3D();
  function burst(count: number, x: number, y: number, z: number, power: number) {
    if (reducedMotion) return;
    for (const bit of bits.filter((b) => b.life <= 0).slice(0, count)) {
      bit.life = 0.7 + Math.random() * 0.4;
      bit.size = 0.02 + Math.random() ** 2 * 0.085;
      bit.at.set(x + (Math.random() - 0.5) * 1.7, y + 0.05, z + (Math.random() - 0.5) * 0.9);
      bit.speed.set((Math.random() - 0.5) * 1.8, (1.2 + Math.random() * 2) * power, Math.random() * 1.1);
    }
  }

  // 간판
  const signs = stops.map(({ find }) => {
    const print = signTexture(find, fonts, rand);
    const dirt = dirtTexture(rand);
    const body = shaded(
      new RoundedBoxGeometry(SIGN_W + 0.05, SIGN_H + 0.05, 0.13, 3, 0.03),
      new MeshStandardMaterial({ color: ERAS[eraOf(find.openedOn)].edge, roughness: 0.6, metalness: 0.25 }),
    );
    const face = shaded(
      new PlaneGeometry(SIGN_W, SIGN_H),
      new MeshStandardMaterial({ map: print, roughness: 0.62, emissive: "#ffffff", emissiveMap: print }),
    );
    face.position.z = 0.067;
    const cover = new Mesh(
      new PlaneGeometry(SIGN_W + 0.04, SIGN_H + 0.04),
      new MeshStandardMaterial({ map: dirt.map, transparent: true, bumpMap: bump, bumpScale: 3, roughness: 1 }),
    );
    cover.position.z = 0.074;
    cover.receiveShadow = true;
    const group = new Group();
    group.add(body, face, cover);
    scene.add(group);
    return { group, face, cover, wipe: dirt.wipe, place: 0, tilt: rand() > 0.5 ? 0.34 : -0.34 };
  });

  const view = { depth: 0, y: 0, dark: 0, zoom: 0, shake: 0, yaw: 0, yawTo: 0, lid: 0 };
  const target = new Vector3();
  const size = { w: 1, h: 1 };
  const started = performance.now();
  let chop = 0;
  let quality = 1;
  let slow = 0;
  let awake = SETTLE_SECONDS;
  let last = started;
  let frame = 0;

  const wake = () => {
    awake = SETTLE_SECONDS;
  };

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    size.w = width;
    size.h = height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * quality);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    wake();
  }

  function step(now: number) {
    frame = requestAnimationFrame(step);
    const gap = now - last;
    last = now;
    const { phase } = store.get();
    const swaying = !reducedMotion && (phase === "found" || phase === "clean");
    // 가만히 있는 동안에는 그리지 않음
    if (document.hidden || (awake <= 0 && !swaying && !store.isHolding())) return;
    awake -= gap / 1000;
    keepPace(gap);
    render(Math.min(0.05, gap / 1000));
  }

  // 느린 기기는 해상도부터 낮추고, 그래도 느리면 2D로 전환
  function keepPace(gap: number) {
    const lowest = quality <= MIN_QUALITY;
    slow = gap > (lowest ? 60 : 40) && gap < 1000 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 40) return;
    slow = 0;
    if (lowest) return onSlow();
    quality = Math.max(MIN_QUALITY, quality - 0.2);
    resize();
  }

  function render(dt: number) {
    const state = store.get();
    const { phase } = state;
    const seconds = (performance.now() - started) / 1000;
    const digging = phase === "digging" && store.isHolding();
    if (digging) {
      chop += dt * 3.4;
      if (chop > 1) {
        chop -= 1;
        burst(12, 0, -view.depth, 1.1, 1);
        shapeFloor(state.depth * 3);
        if (!reducedMotion) view.shake = 1;
        navigator.vibrate?.(8);
      }
    }
    // 한 삽씩 내려가는 리듬
    const depthTo = Math.max(0, state.depth - (digging ? (1 - ease(chop)) * 0.12 : 0));
    view.depth = damp(view.depth, depthTo, 16, dt);
    view.shake = damp(view.shake, 0, 9, dt);
    view.zoom = damp(view.zoom, phase === "bottom" ? 1 : 0, 2.2, dt);
    view.dark = damp(view.dark, unit((view.depth - 0.6) / 3.4), 5, dt);
    view.yaw = damp(view.yaw, view.yawTo, 7, dt);
    view.lid = damp(view.lid, view.depth > 0.02 ? 1 : 0, 10, dt);

    surface.constant = -view.depth;
    floor.position.y = -view.depth - 0.02;
    floor.visible = view.depth > 0.03;
    lid.visible = view.lid < 0.6;

    const zoom = ease(unit(view.zoom));
    background.lerpColors(DAY, NIGHT, ease(view.dark));
    sky.intensity = 1.75 - view.dark * (1.45 - view.zoom * 0.65);
    sun.intensity = 2.6 - view.dark * (2.25 - view.zoom * 1.05);
    const sunY = zoom > 0.5 ? 0 : -view.depth;
    sun.target.position.set(0, sunY, 0);
    sun.position.set(-5, sunY + 8.5, 7);
    lamp.position.set(1.3, -view.depth + 3.6, 7.2);
    lamp.target.position.set(0, -view.depth + 0.4, 0.4);
    lamp.intensity = view.dark * 46 * (1 - zoom * 0.85);

    // 세로 화면은 폭, 가로 화면은 높이에 맞춤
    const street = 1 - ease(unit(view.depth / 2.6));
    const narrow = unit((1.25 - camera.aspect) / 0.75);
    const reach = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2));
    const near = 17 + street * 4.5 + narrow * (5.5 + street * 3);
    // 바닥에서는 위아래 글자를 피해 지붕부터 바닥까지 한눈에
    const room = Math.max(0.3, 1 - (HEAD_PX + FOOT_PX) / size.h);
    const tall = Math.max((bottom + 7.4) / room, 8.4 / camera.aspect);
    const whole = (1 - bottom) / 2 - (tall * (FOOT_PX - HEAD_PX)) / 2 / size.h;
    const dist = lerp(near, tall / reach, zoom);
    const focus = -view.depth + 0.9 + street * 0.15 - (1 - street) * 0.35;
    view.y = damp(view.y, lerp(focus, whole, zoom), 9, dt);
    const pitch = 0.2 + street * 0.22 - zoom * 0.12;
    const yaw = lerp(0.1 + street * 0.42, 0.26, zoom) + view.yaw;
    const jolt = Math.sin(seconds * 60) * view.shake * 0.018;
    const lower = (narrow * (0.35 + street * 0.65) + street * 0.5) * (1 - zoom);
    target.set(0, view.y + jolt - lower, 0.3);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(dist)
      .add(target);
    camera.lookAt(target);

    const active = activeIndex(state);
    signs.forEach((sign, i) => {
      const { group, face, cover } = sign;
      const at = stops[i]!.depth;
      const inHand = i === active && (phase === "found" || phase === "clean");
      const onWall = i < active;
      // 0 땅속, 1 손에 듦, 2 벽에 걸림
      sign.place = damp(sign.place, onWall ? 2 : inHand ? 1 : 0, onWall ? 5 : 4.2, dt);
      group.visible = sign.place > 0.004 || (i === active && at - view.depth < 0.5);
      if (!group.visible) return;
      const hand = ease(unit(sign.place));
      const wall = ease(unit(sign.place - 1));
      const held = hand * (1 - wall);
      const sway = reducedMotion ? 0 : held * Math.sin(seconds * 1.1) * 0.012;
      group.position.set(
        0,
        lerp(-at - 0.12, -at + 1.35, hand) + Math.sin(hand * Math.PI) * 0.35 - wall * 0.55,
        lerp(1.15, FRONT + 0.35, hand) + wall * (WALL - FRONT - 0.25) + zoom * wall * 2.3,
      );
      group.rotation.set((1 - hand) * -0.7, (1 - hand) * 0.25 + held * yaw * 0.7, (1 - hand) * sign.tilt + sway);
      group.scale.setScalar(0.86 + held * 0.36 + wall * zoom);
      // 벽에 건 간판은 바닥에 닿을 때까지 어둡게
      face.material.emissiveIntensity = wall * zoom * 0.62;
      face.material.color.setScalar(1 - wall * (1 - zoom) * 0.8);
      if (onWall) cover.material.opacity = 0;
      else if (phase === "clean" && inHand) cover.material.opacity = damp(cover.material.opacity, 0, 7, dt);
      cover.visible = cover.material.opacity > 0.01;
    });

    bits.forEach((bit, i) => {
      if (bit.life > 0) {
        bit.life -= dt;
        bit.speed.y -= 9 * dt;
        bit.at.addScaledVector(bit.speed, dt);
        bit.turn.x += dt * 6;
        if (bit.at.y < -view.depth && bit.speed.y < 0 && bit.at.z < FRONT) bit.speed.set(0, 0, 0);
      }
      dummy.position.copy(bit.at);
      dummy.rotation.copy(bit.turn);
      dummy.scale.setScalar(bit.life > 0 ? bit.size * unit(bit.life * 4) : 0);
      dummy.updateMatrix();
      crumbs.setMatrixAt(i, dummy.matrix);
    });
    crumbs.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const unsubscribe = store.subscribe(wake);
  resize();
  // 이어 하던 자리에서 바로 시작
  render(100);
  frame = requestAnimationFrame(step);

  const ray = new Raycaster();
  const point = new Vector2();
  return {
    turn(dx: number) {
      view.yawTo = clamp(view.yawTo + dx * 0.005, -0.7, 0.55);
      wake();
    },
    settle() {
      view.yawTo = 0;
      wake();
    },
    // 닦은 위치를 간판의 왼쪽 위 기준 0~1로 돌려줌
    rub(x: number, y: number): [number, number] | null {
      const state = store.get();
      const sign = signs[activeIndex(state)];
      if (!sign || state.phase !== "found") return null;
      point.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObject(sign.cover)[0];
      if (!hit?.uv) return null;
      if (Math.random() > 0.6) burst(1, hit.point.x, hit.point.y, hit.point.z, 0.3);
      const at: [number, number] = [hit.uv.x, 1 - hit.uv.y];
      sign.wipe(...at);
      return at;
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      unsubscribe();
      const textures = new Set<Texture | null>([bump]);
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        const material = o.material as MeshStandardMaterial;
        textures.add(material.map);
        material.dispose();
      });
      textures.forEach((t) => t?.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
