import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  OrthographicCamera,
  Path,
  PCFShadowMap,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Shape as OutlineShape,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { MapPin } from "@/lib/map/pins";
import type { District, Shape, Zone } from "@/lib/map/schema";

const YAW = -0.42;
const PITCH = 0.8;
const TAP_PX = 30;
const HEAD_PX = 60;
const SETTLE_SECONDS = 3;
// 조각 사이를 벌리는 정도
const DISTRICT_GAP = 0.035;
const DONG_GAP = 0.06;
// 핀을 고르면 주변 핀도 누르기 쉽도록 최소 이만큼 확대. 10m당 px
const PIN_SCALE = 6;
const PLASTER = new Color("#fbfaf7");
const HOVER = new Color("#ffffff");
const FADED = new Color("#e4e1db");
const PIN = new Color("#1a1816");
const PICKED = new Color("#a92a1c");

const { damp, lerp } = MathUtils;

const TOWARD = new Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));
const RIGHT = new Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
const UP = new Vector3().crossVectors(TOWARD, RIGHT);

type Named = Pick<Zone, "code" | "name">;
export type Selection = { district: Named | null; dong: Named | null; pin: MapPin | null };
export type MapHandle = ReturnType<typeof createMap>;

type Bounds = { a: number; b: number; w: number; h: number };
type Pose = { y: number; thick: number; opacity: number; spread: number };
type Slab = {
  zone: Zone;
  group: Group;
  mesh: Mesh<ExtrudeGeometry, MeshStandardMaterial>;
  // 상위 구역의 중심에서 벌어지는 방향
  away: Vector2;
  center: Vector2;
  bounds: Bounds;
  now: Pose;
  to: Pose;
};

type Options = {
  districts: District[];
  pins: MapPin[];
  // 화면 아래 글자가 차지하는 높이
  footPx: number;
  // data-code가 있는 요소를 해당 구역 위에 따라다니게 함
  marks: HTMLElement;
  reducedMotion: boolean;
  onSelect: (selection: Selection) => void;
  onHover: (zone: Zone | null) => void;
};

const eachPoint = (shape: Shape, visit: (x: number, y: number) => void) => {
  for (const [outline] of shape) for (let i = 0; i < outline!.length; i += 2) visit(outline![i]!, outline![i + 1]!);
};

function centerOf(shape: Shape) {
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  eachPoint(shape, (x, y) => {
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y);
    box.y1 = Math.max(box.y1, y);
  });
  return new Vector2((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
}

// 지도 위 한 점을 카메라에서 본 가로, 세로 위치
const seen = (x: number, y: number) => ({ a: x * RIGHT.x - y * RIGHT.z, b: x * UP.x - y * UP.z });

function boundsOf(shapes: Shape[]): Bounds {
  const box = { a0: Infinity, a1: -Infinity, b0: Infinity, b1: -Infinity };
  for (const shape of shapes) {
    eachPoint(shape, (x, y) => {
      const { a, b } = seen(x, y);
      box.a0 = Math.min(box.a0, a);
      box.a1 = Math.max(box.a1, a);
      box.b0 = Math.min(box.b0, b);
      box.b1 = Math.max(box.b1, b);
    });
  }
  return { a: (box.a0 + box.a1) / 2, b: (box.b0 + box.b1) / 2, w: box.a1 - box.a0, h: box.b1 - box.b0 };
}

function toOutline(rings: number[][]) {
  const [outline, ...holes] = rings.map((ring) =>
    Array.from({ length: ring.length / 2 }, (_, i) => new Vector2(ring[i * 2]!, ring[i * 2 + 1]!)),
  );
  const shape = new OutlineShape(outline);
  shape.holes.push(...holes.map((points) => new Path(points)));
  return shape;
}

function makeSlab(zone: Zone, parent: Vector2, bevel: number): Slab {
  const geometry = new ExtrudeGeometry(zone.shape.map(toOutline), {
    depth: 0.8,
    bevelThickness: 0.1,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, 0.1);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: PLASTER, roughness: 0.95, transparent: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new Group();
  group.add(mesh);
  const center = centerOf(zone.shape);
  const pose = { y: 0, thick: 1, opacity: 1, spread: 0 };
  const away = center.clone().sub(parent);
  return { zone, group, mesh, center, away, bounds: boundsOf([zone.shape]), now: { ...pose }, to: { ...pose } };
}

export function createMap(host: HTMLElement, options: Options) {
  const { districts, pins, marks, footPx, reducedMotion, onSelect, onHover } = options;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  host.append(renderer.domElement);

  const scene = new Scene();
  const world = new Group();
  scene.add(world);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 40_000);
  const sun = new DirectionalLight("#fff6ea", 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  scene.add(new HemisphereLight("#ffffff", "#cfc8bd", 1.9), sun, sun.target);
  const floor = new Mesh(new PlaneGeometry(40_000, 40_000), new ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const seoulCenter = centerOf(districts.flatMap((d) => d.shape));
  const seoulBounds = boundsOf(districts.map((d) => d.shape));
  const slabs = districts.map((d) => makeSlab(d, seoulCenter, 8));
  for (const slab of slabs) world.add(slab.group);

  // 동은 처음 고른 구만 만들어 둠
  const dongsOf = new Map<string, Slab[]>();
  function openDongs(code: string) {
    let dongs = dongsOf.get(code);
    if (!dongs) {
      const district = slabs.find((s) => s.zone.code === code)!;
      dongs = (district.zone as District).dongs.map((d) => makeSlab(d, district.center, 2));
      for (const dong of dongs) {
        dong.now = { ...district.now, spread: 0 };
        world.add(dong.group);
      }
      dongsOf.set(code, dongs);
    }
    return dongs;
  }

  // 가게 핀
  const headShape = new SphereGeometry(1, 20, 14);
  const stemShape = new CylinderGeometry(1, 1, 1, 8);
  stemShape.translate(0, 0.5, 0);
  const pinMaterial = new MeshStandardMaterial({ roughness: 0.5 });
  const heads = new InstancedMesh(headShape, pinMaterial, Math.max(1, pins.length));
  const stems = new InstancedMesh(stemShape, new MeshStandardMaterial({ color: PIN, roughness: 0.8 }), heads.count);
  for (const mesh of [heads, stems]) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    world.add(mesh);
  }
  const pinNow = pins.map((_, i) => ({ size: 0, wait: 0, color: PIN.clone(), order: (i * 0.618) % 1 }));
  const pinTop = pins.map(() => new Vector3());

  const size = { w: 1, h: 1 };
  const view = { a: seoulBounds.a, b: seoulBounds.b, zoom: 0 };
  let selection: Selection = { district: null, dong: null, pin: null };
  let hovered: Zone | null = null;
  let scale = 1;
  let started = false;
  let awake = SETTLE_SECONDS;
  let last = performance.now();
  let frame = 0;

  const slabOf = (list: Slab[], zone: Named | null) => list.find((s) => s.zone.code === zone?.code);

  function goal() {
    const { district, dong, pin } = selection;
    const parent = slabOf(slabs, district);
    const focus = slabOf(district ? openDongs(district.code) : [], dong) ?? parent;
    const bounds = focus?.bounds ?? seoulBounds;
    // 조각이 벌어진 만큼 중심도 이동
    const x = (parent?.away.x ?? 0) * DISTRICT_GAP + (dong && focus ? focus.away.x * DONG_GAP : 0);
    const y = (parent?.away.y ?? 0) * DISTRICT_GAP + (dong && focus ? focus.away.y * DONG_GAP : 0);
    const margin = Math.min(64, size.w * 0.06);
    const room = { w: Math.min(size.w - margin * 2, 1000), h: size.h - HEAD_PX - footPx - 60 };
    const whole = Math.min(room.w / bounds.w, room.h / bounds.h) * 0.94;
    if (pin && whole < PIN_SCALE) return { ...seen(pin.at[0] + x, pin.at[1] + y), scale: PIN_SCALE };
    const shift = seen(x, y);
    return { a: bounds.a + shift.a, b: bounds.b + shift.b, scale: whole };
  }

  // 두께와 높이는 확대 정도와 관계없이 화면에서 비슷하게 보이도록 px 기준
  function retarget() {
    const { district, dong } = selection;
    const px = 1 / goal().scale;
    for (const slab of slabs) {
      const open = slab.zone.code === district?.code;
      slab.to = !district
        ? { y: 0, thick: 9 * px, opacity: 1, spread: 1 }
        : { y: (open ? 16 : -40) * px, thick: 10 * px, opacity: open ? 1 : 0, spread: 1 };
    }
    if (district) openDongs(district.code);
    for (const [code, dongs] of dongsOf) {
      for (const slab of dongs) {
        const lead = slab.zone.code === dong?.code;
        const parent = slabOf(slabs, { code, name: "" })!;
        slab.to =
          code !== district?.code
            ? { ...parent.to, spread: 0 }
            : {
                y: (dong && !lead ? -40 : 16) * px,
                thick: 10 * px,
                opacity: dong && !lead ? 0 : 1,
                spread: 1,
              };
      }
    }
    pins.forEach((pin, i) => {
      if (pin.district !== district?.code) pinNow[i]!.wait = 0;
      else if (pinNow[i]!.size === 0) pinNow[i]!.wait = reducedMotion ? 0 : 0.35 + pinNow[i]!.order * 0.5;
    });
    awake = SETTLE_SECONDS;
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    size.w = width;
    size.h = height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height);
    retarget();
  }

  function pose(slab: Slab, dt: number, factor: number) {
    const { now, to } = slab;
    for (const key of ["y", "thick", "opacity", "spread"] as const) now[key] = damp(now[key], to[key], 6, dt);
    const lift = hovered?.code === slab.zone.code ? 5 / scale : 0;
    slab.group.position.set(slab.away.x * now.spread * factor, now.y + lift, -slab.away.y * now.spread * factor);
    slab.mesh.scale.y = Math.max(now.thick, 0.01);
    const { material } = slab.mesh;
    material.opacity = now.opacity;
    material.transparent = now.opacity < 0.99;
    material.color.lerpColors(FADED, lift ? HOVER : PLASTER, now.opacity);
    slab.mesh.castShadow = now.opacity > 0.9;
  }

  const dummy = new Object3D();
  const at = new Vector3();
  const slabTop = (slab: Slab) => slab.group.position.y + slab.mesh.scale.y;

  function render(dt: number) {
    const { district, dong, pin: picked } = selection;
    const to = goal();
    const seconds = performance.now() / 1000;
    view.a = damp(view.a, to.a, 5, dt);
    view.b = damp(view.b, to.b, 5, dt);
    view.zoom = damp(view.zoom, Math.log(to.scale), 5, dt);
    scale = Math.exp(view.zoom);

    const [halfW, halfH] = [size.w / 2 / scale, size.h / 2 / scale];
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    camera.updateProjectionMatrix();
    const target = at
      .set(0, 0, 0)
      .addScaledVector(RIGHT, view.a)
      .addScaledVector(UP, view.b - (footPx - HEAD_PX) / 2 / scale);
    camera.position.copy(target).addScaledVector(TOWARD, 20_000);
    camera.lookAt(target);

    // 그림자는 지금 보이는 범위만 계산
    const reach = Math.max(halfW, halfH) * 1.5;
    const middle = target.clone().addScaledVector(TOWARD, -target.y / TOWARD.y);
    sun.target.position.copy(middle);
    sun.position.copy(middle).add(new Vector3(-0.55, 1, 0.35).multiplyScalar(reach * 2));
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 6 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = reach * 0.002;
    floor.position.y = -34 / scale;
    world.position.y = reducedMotion ? 0 : (Math.sin(seconds * 1.2) * 3) / scale;

    for (const slab of slabs) {
      pose(slab, dt, DISTRICT_GAP);
      const dongs = dongsOf.get(slab.zone.code);
      const split = slab.zone.code === district?.code || (dongs?.some((d) => d.now.spread > 0.03) ?? false);
      slab.group.visible = !split && slab.now.opacity > 0.01;
      for (const d of dongs ?? []) {
        pose(d, dt, DONG_GAP);
        d.group.position.x += slab.group.position.x;
        d.group.position.z += slab.group.position.z;
        d.group.visible = split && d.now.opacity > 0.01;
      }
    }

    pins.forEach((pin, i) => {
      const state = pinNow[i]!;
      const slab = dongsOf.get(pin.district)?.find((d) => d.zone.code === pin.dong);
      const shown = pin.district === district?.code && (!dong || pin.dong === dong.code);
      const chosen = pin.path === picked?.path;
      state.wait = Math.max(0, state.wait - dt);
      const goalSize = !shown || state.wait > 0 ? 0 : chosen ? 1.5 : dong ? 1 : 0.5;
      state.size = damp(state.size, goalSize, 9, dt);
      state.color.lerp(chosen ? PICKED : PIN, 1 - Math.exp(-10 * dt));
      const unit = state.size < 0.01 || !slab ? 0 : state.size / scale;
      if (slab) {
        at.set(pin.at[0] + slab.group.position.x, slabTop(slab), -pin.at[1] + slab.group.position.z);
      }
      dummy.position.copy(at);
      dummy.scale.set(unit * 1.1, unit * 22, unit * 1.1);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      dummy.position.y += unit * 22;
      dummy.scale.setScalar(unit * 6);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      heads.setColorAt(i, state.color);
      pinTop[i]!.copy(dummy.position);
    });
    heads.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;

    renderer.render(scene, camera);
    placeMarks();
  }

  // 화면 좌표(px)로 변환
  function toScreen(point: Vector3) {
    at.copy(point).add(world.position).project(camera);
    return { x: ((at.x + 1) / 2) * size.w, y: ((1 - at.y) / 2) * size.h };
  }

  const zoneTop = new Vector3();
  function placeMarks() {
    for (const el of marks.children as HTMLCollectionOf<HTMLElement>) {
      const slab = shownSlabs().find((s) => s.zone.code === el.dataset.code);
      el.hidden = !slab;
      if (!slab) continue;
      const { x, z } = slab.group.position;
      const spot = toScreen(zoneTop.set(slab.center.x + x, slabTop(slab), z - slab.center.y));
      el.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
    }
  }

  const shownSlabs = () => {
    const dongs = selection.district ? (dongsOf.get(selection.district.code) ?? []) : [];
    return [...slabs.filter((s) => s.zone.code !== selection.district?.code), ...dongs];
  };

  const ray = new Raycaster();
  const point = new Vector2();
  function slabAt(x: number, y: number): Slab | null {
    point.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
    ray.setFromCamera(point, camera);
    const shown = shownSlabs().filter((s) => s.group.visible);
    const hit = ray.intersectObjects(shown.map((s) => s.mesh))[0];
    return shown.find((s) => s.mesh === hit?.object) ?? null;
  }

  function pinAt(x: number, y: number): MapPin | null {
    let best: MapPin | null = null;
    let nearest = TAP_PX;
    pins.forEach((pin, i) => {
      if (pin.dong !== selection.dong?.code) return;
      const spot = toScreen(pinTop[i]!);
      const distance = Math.hypot(spot.x - x, spot.y - y);
      if (distance < nearest) [best, nearest] = [pin, distance];
    });
    return best;
  }

  function tap(x: number, y: number) {
    const pin = pinAt(x, y);
    if (pin) return onSelect({ ...selection, pin });
    const { district, dong } = selection;
    const zone = slabAt(x, y)?.zone;
    if (!zone) return onSelect({ district: dong ? district : null, dong: null, pin: null });
    if (districts.some((d) => d.code === zone.code)) return onSelect({ district: zone, dong: null, pin: null });
    return onSelect({ district, dong: zone, pin: null });
  }

  function hover(x: number, y: number) {
    const slab = slabAt(x, y);
    const zone = slab && slab.zone.code !== selection.dong?.code ? slab.zone : null;
    host.style.cursor = zone || pinAt(x, y) ? "pointer" : "";
    if (zone?.code === hovered?.code) return;
    hovered = zone;
    awake = SETTLE_SECONDS;
    onHover(zone);
  }

  function step(now: number) {
    frame = requestAnimationFrame(step);
    const gap = Math.min(0.05, (now - last) / 1000);
    last = now;
    // 떠 있는 움직임은 서울 전체에서만. 나머지는 멈추면 그리지 않음
    const floating = !reducedMotion && !selection.dong;
    if (document.hidden || (awake <= 0 && !floating)) return;
    awake -= gap;
    render(gap);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    show(next: Selection) {
      selection = next;
      if (hovered) onHover((hovered = null));
      retarget();
      if (started) return;
      started = true;
      // 첫 화면은 움직임 없이 자리부터 잡음
      render(100);
      if (!reducedMotion && !next.district) {
        slabs.forEach((slab, i) => {
          slab.now.y = lerp(-160, -60, (i * 0.618) % 1) / scale;
          slab.now.opacity = 0;
        });
      }
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
    tap,
    hover,
    leave() {
      if (!hovered) return;
      hovered = null;
      awake = SETTLE_SECONDS;
      onHover(null);
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        (o.material as MeshStandardMaterial).dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
