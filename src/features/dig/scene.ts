import {
  Color,
  DirectionalLight,
  type Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SpotLight,
  Sprite,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Fonts } from "@/features/signs/fonts";
import { seeded } from "@/lib/random";
import { activeIndex } from "./machine";
import { building, LAND, shaded, soilBlock, SOIL_WIDTH, tree } from "./models";
import { createParticles } from "./particles";
import { relicModel } from "./relicModels";
import { type FossilKind, placeRelics } from "./relics";
import { signModel } from "./signModel";
import { bumpTexture, soilTexture } from "./textures";
import type { DigViewProps } from "./types";

const { side: SIDE, back: BACK, front: FRONT, hole: HOLE, wall: WALL } = LAND;
// 다 닦은 간판을 크게 터는 시간과 횟수
const SHAKE_SECONDS = 1.15;
const SHAKE_SWINGS = 7;
const MAX_SWING = 0.42;
// 기록이 끝난 바닥 아래의 화석: 종류, 가로 위치, 바닥에서의 깊이, 크기, 기울기
const FOSSILS: [FossilKind, number, number, number, number][] = [
  ["pottery", -2.15, 0.45, 0.8, 0.35],
  ["skeleton", 0.55, 1.35, 1.35, 0.08],
  ["ammonite", -1.95, 1.65, 0.75, 0.5],
  ["shell", -0.85, 0.55, 0.85, -0.35],
];
const DAY = new Color("#e8e6e1");
const NIGHT = new Color("#17120f");
const MIN_QUALITY = 0.6;
const SETTLE_SECONDS = 4;
const HEAD_PX = 56;
const FOOT_PX = 270;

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

  const particles = createParticles(scene, FRONT);
  const pmrem = new PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();

  // 간판
  const signOf = ({ sign: spec }: (typeof stops)[number]) => {
    const model = signModel(spec, fonts, room.texture, bump, rand);
    scene.add(model.group);
    const tilt = rand() > 0.5 ? 0.34 : -0.34;
    return { ...model, spec, tilt, place: 0, swing: 0, speed: 0, shake: 0, swung: 0, on: 0 };
  };
  const signs: ReturnType<typeof signOf>[] = [];
  const buildSigns = (count: number) => {
    while (signs.length < Math.min(count, stops.length)) signs.push(signOf(stops[signs.length]!));
  };
  // 화면을 먼저 보여 주고 나머지는 한 개씩 준비
  buildSigns(activeIndex(store.get()) + 1);

  // 땅속 물건. 그 깊이까지 파야 드러남
  type Buried = { group: Group; depth: number; fossil: boolean; shown: number; z: number; lift: number; size: number };
  const buried: Buried[] = [];
  const bury = (b: Buried) => {
    b.group.visible = false;
    scene.add(b.group);
    buried.push(b);
  };
  const waiting: (() => void)[] = [
    ...stops.map((_, i) => () => buildSigns(i + 1)),
    ...placeRelics(plan, seeded(`${shop.slug}/땅속`)).map((r) => () => {
      const group = relicModel(r.kind, room.texture);
      group.position.set(r.x, -r.depth, r.spot === "back" ? WALL : FRONT);
      group.rotation.set(-0.12, r.turn * 0.35, r.turn);
      bury({ group, depth: r.depth + 0.1, fossil: false, shown: 0, z: group.position.z, lift: 0.06, size: 1.12 });
    }),
    ...FOSSILS.map(([kind, x, below, size, turn]) => () => {
      const group = relicModel(kind, room.texture);
      group.position.set(x, -bottom - below, FRONT);
      group.rotation.set(0, 0, turn);
      bury({ group, depth: bottom, fossil: true, shown: 0, z: FRONT, lift: -0.02, size });
    }),
  ];
  let preparing = 0;
  function prepare() {
    waiting.shift()?.();
    wake();
    if (waiting.length > 0) preparing = window.setTimeout(prepare, 40);
  }

  const view = { depth: 0, y: 0, dark: 0, zoom: 0, shake: 0, yaw: 0, yawTo: 0, lid: 0 };
  const target = new Vector3();
  const size = { w: 1, h: 1 };
  const started = performance.now();
  let chop = 0;
  let drizzle = 0;
  let phaseSeen = store.get().phase;
  let rubbedAt: number | null = null;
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

  const burst: typeof particles.burst = (b) => {
    if (!reducedMotion) particles.burst(b);
  };

  // 문지른 힘으로 기울었다가 튕겨 돌아옴. 다 닦으면 크게 털기
  function swingOf(sign: (typeof signs)[number], dt: number): number {
    sign.speed += (-95 * sign.swing - 5.5 * sign.speed) * dt;
    sign.swing = clamp(sign.swing + sign.speed * dt, -MAX_SWING, MAX_SWING);
    if (sign.shake <= 0) return sign.swing;
    sign.shake = Math.max(0, sign.shake - dt);
    const t = 1 - sign.shake / SHAKE_SECONDS;
    for (let i = 0; i < 7; i++) sign.wipe(Math.random(), Math.random());
    const swung = Math.floor(t * SHAKE_SWINGS + 0.5);
    if (swung > sign.swung) {
      sign.swung = swung;
      const left = 1 - t;
      burst({
        at: sign.group.position.clone().setZ(FRONT + 0.6),
        spread: [sign.spec.w, sign.spec.h * 0.8, 0.1],
        chunks: 9 * left,
        crumbs: 60 * left,
        dust: 4 * left,
        up: 1,
        lean: swung % 2 ? 2.6 : -2.6,
        toward: 0.08,
      });
    }
    return sign.swing + Math.sin(t * SHAKE_SWINGS * Math.PI) * 0.34 * Math.exp(-1.4 * t);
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
        burst({ at: new Vector3(0, -view.depth, 1.1), spread: [2.2, 0, 1.7], chunks: 12, crumbs: 74, dust: 8, up: 5.4, toward: 0.16 });
        shapeFloor(state.depth * 3);
        if (!reducedMotion) view.shake = 1;
        navigator.vibrate?.(8);
      }
      // 벽에서 계속 부스러지는 흙
      drizzle += dt * 26;
      for (; drizzle > 1; drizzle--) {
        const x = (Math.random() > 0.5 ? 1 : -1) * (HOLE - 0.1);
        const y = -view.depth + 0.6 + Math.random() * Math.min(2.4, view.depth);
        burst({ at: new Vector3(x, y, 1.2), spread: [0.1, 0.2, 1.8], crumbs: 1, up: 0.3, lean: x > 0 ? -0.5 : 0.5 });
      }
    }
    if (phase !== phaseSeen) {
      if (phase === "clean" && phaseSeen === "found" && !reducedMotion) {
        const sign = signs[activeIndex(state)]!;
        sign.shake = SHAKE_SECONDS;
        sign.swung = 0;
      }
      rubbedAt = null;
      phaseSeen = phase;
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
    const jolt = Math.sin(seconds * 60) * view.shake * 0.03;
    const lower = (narrow * (0.35 + street * 0.65) + street * 0.5) * (1 - zoom);
    target.set(0, view.y + jolt - lower, 0.3);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(dist)
      .add(target);
    camera.lookAt(target);

    const active = activeIndex(state);
    buildSigns(active + 1);
    signs.forEach((sign, i) => {
      const { group, cover, spec } = sign;
      const at = stops[i]!.depth;
      const inHand = i === active && (phase === "found" || phase === "clean");
      const onWall = i < active;
      const cleaned = onWall || (inHand && phase === "clean");
      // 0 땅속, 1 손에 듦, 2 벽에 걸림
      sign.place = damp(sign.place, onWall ? 2 : inHand ? 1 : 0, onWall ? 5 : 4.2, dt);
      group.visible = sign.place > 0.004 || (i === active && at - view.depth < 0.5);
      if (!group.visible) return;
      const hand = ease(unit(sign.place));
      const wall = ease(unit(sign.place - 1));
      const held = hand * (1 - wall);
      const angle = held * swingOf(sign, dt) + (reducedMotion ? 0 : held * Math.sin(seconds * 1.1) * 0.012);
      const scale = lerp(0.86 + held * 0.36, Math.min(1.86, 2.2 / spec.h), wall * zoom);
      // 위쪽을 잡고 흔드는 움직임
      const hang = (spec.h / 2) * scale + 0.3;
      group.position.set(
        Math.sin(angle) * hang,
        lerp(-at - 0.12, -at + 1.35, hand) + Math.sin(hand * Math.PI) * 0.35 - wall * 0.55 + (1 - Math.cos(angle)) * hang,
        lerp(1.15, FRONT + 0.35, hand) + wall * (WALL - FRONT - 0.2) + zoom * wall * 2.3,
      );
      group.rotation.set(
        (1 - hand) * -0.7,
        (1 - hand) * 0.25 + held * yaw * 0.7 + angle * 0.45,
        (1 - hand) * sign.tilt + angle,
      );
      group.scale.setScalar(scale);

      sign.on = damp(sign.on, cleaned && sign.shake < 0.3 ? 1 : 0, 6, dt);
      const flicker = reducedMotion || sign.on > 0.93 || Math.sin(seconds * 61) > -0.3 ? 1 : 0.25;
      // 벽에 건 간판은 바닥에 닿을 때까지 어둡게
      sign.shade(sign.on * flicker, wall * zoom, wall * (1 - zoom));
      const { material } = cover;
      if (onWall) material.opacity = 0;
      else if (cleaned && sign.shake < SHAKE_SECONDS * 0.55) material.opacity = damp(material.opacity, 0, 8, dt);
      cover.visible = material.opacity > 0.01;
    });

    for (const b of buried) {
      const out = b.fossil ? phase === "bottom" : view.depth > b.depth;
      if (out && b.shown < 0.01 && !b.fossil && digging) {
        burst({ at: b.group.position.clone().setZ(b.z + 0.1), spread: [0.4, 0.3, 0], crumbs: 14, dust: 1, up: 1.4 });
      }
      b.shown = damp(b.shown, out ? 1 : 0, 6, dt);
      b.group.visible = b.shown > 0.01;
      b.group.position.z = b.z + b.lift - (1 - b.shown) * 0.4;
      b.group.scale.setScalar(b.size * (0.7 + b.shown * 0.3));
    }

    particles.update(dt, -view.depth, view.dark * (1 - zoom), camera);
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const unsubscribe = store.subscribe(wake);
  resize();
  // 이어 하던 자리에서 바로 시작
  render(100);
  frame = requestAnimationFrame(step);
  preparing = window.setTimeout(prepare, 200);

  const ray = new Raycaster();
  const point = new Vector2();
  return {
    turn(dx: number) {
      view.yawTo = clamp(view.yawTo + dx * 0.005, -0.7, 0.55);
      wake();
    },
    settle() {
      view.yawTo = 0;
      rubbedAt = null;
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
      if (!hit?.uv) {
        rubbedAt = null;
        return null;
      }
      const push = rubbedAt === null ? 0 : clamp(x - rubbedAt, -40, 40);
      rubbedAt = x;
      if (!reducedMotion) sign.speed += push * 0.02;
      burst({
        at: hit.point,
        spread: [0.25, 0.2, 0],
        chunks: Math.random() > 0.8 ? 1 : 0,
        crumbs: 4,
        dust: Math.random() > 0.85 ? 1 : 0,
        up: 0.7,
        lean: Math.sign(push) * 1.3,
      });
      const at: [number, number] = [hit.uv.x, 1 - hit.uv.y];
      sign.wipe(...at);
      return at;
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearTimeout(preparing);
      observer.disconnect();
      unsubscribe();
      const textures = new Set<Texture>([bump]);
      scene.traverse((o) => {
        if (!(o instanceof Mesh || o instanceof Sprite)) return;
        o.geometry.dispose();
        for (const value of Object.values(o.material)) if (value instanceof Texture) textures.add(value);
        o.material.dispose();
      });
      textures.forEach((t) => t.dispose());
      room.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
