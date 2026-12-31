"use client";

import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Group, type InstancedMesh, MathUtils, type Mesh, Object3D, type PerspectiveCamera } from "three";
import { Building } from "./Building";
import { depthAt } from "./layout";
import { Props } from "./Props";
import { dirtLayer, type Fonts, label, loadFonts, signBack, signFront, SIGN_RATIO } from "./textures";
import type { DigViewProps } from "./types";

const WIDTH = 5.2;
const DEPTH = 4.6;
const HOLE = 2.9;
const HOLE_DEPTH = 1.7;
const SIDE = (WIDTH - HOLE) / 2;
const FRONT = DEPTH / 2;
const BAND = 1.4;
const SOILS = ["#8a5a35", "#7a4a28", "#6b4022", "#7d5230", "#5e381e"];
const INSIDE = "#38210f";
const SIGN_W = 2.4;
const SIGN_H = SIGN_W / SIGN_RATIO;
const FOV = 30;
const CHUNKS = 18;

type SceneProps = DigViewProps & { onReady: () => void; onSlow: () => void };

export function DigScene(props: SceneProps) {
  const { shop, plan } = props;
  const [fonts, setFonts] = useState<Fonts | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let alive = true;
    loadFonts([shop.name, ...plan.stops.map((s) => s.find.name)]).then((f) => alive && setFonts(f));
    return () => {
      alive = false;
    };
  }, [shop, plan]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry!.isIntersecting));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      {fonts && (
        <Canvas
          frameloop={visible ? "demand" : "never"}
          dpr={[1, 2]}
          flat
          camera={{ fov: FOV, near: 0.5, far: 120, position: [0, 3, 18] }}
          style={{ touchAction: "pan-y" }}
        >
          <ambientLight intensity={1.5} />
          <directionalLight position={[4, 8, 9]} intensity={2} />
          <World {...props} fonts={fonts} />
        </Canvas>
      )}
    </div>
  );
}

function World({ shop, plan, store, reducedMotion, onRub, onReady, onSlow, fonts }: SceneProps & { fonts: Fonts }) {
  const { gl, size, invalidate } = useThree();
  const cake = useRef<Group>(null);
  const fill = useRef<Group>(null);
  const shovel = useRef<Group>(null);
  const signs = useRef<(Group | null)[]>([]);
  const chunks = useRef<InstancedMesh>(null);
  const spin = useRef({ target: 0, dragging: false, x: 0 });
  const pace = useRef({ frames: 0, time: 0 });
  const first = useRef(true);

  const height = plan.bottom + 1.6;
  const bands = useMemo(
    () =>
      Array.from({ length: Math.ceil(height / BAND) }, (_, i) => ({
        top: i * BAND,
        h: Math.min(BAND, height - i * BAND),
        color: SOILS[i % SOILS.length]!,
      })),
    [height],
  );

  useEffect(() => store.subscribe(() => invalidate()), [store, invalidate]);
  useEffect(() => invalidate(), [size, invalidate]);

  // 좌우로 끌어 돌려 보기
  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      if (store.get().phase !== "pulled") spin.current = { ...spin.current, dragging: true, x: e.clientX };
    };
    const move = (e: PointerEvent) => {
      const s = spin.current;
      if (!s.dragging) return;
      s.target = MathUtils.clamp(s.target + (e.clientX - s.x) * 0.006, -0.7, 0.7);
      s.x = e.clientX;
      invalidate();
    };
    const up = () => {
      spin.current.dragging = false;
      invalidate();
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [gl, store, invalidate]);

  useFrame(({ camera, clock }, rawDelta) => {
    const { phase, depth, hung } = store.get();
    const holding = store.isHolding();
    const dt = Math.min(rawDelta, 0.05);
    let moving = holding;
    const snap = first.current || reducedMotion;
    const ease = (from: number, to: number, speed = 6) => {
      if (snap || Math.abs(from - to) < 0.002) return to;
      moving = true;
      return MathUtils.damp(from, to, speed, dt);
    };

    // 카메라
    const cam = camera as PerspectiveCamera;
    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const aspect = size.width / size.height;
    const fitWidth = (WIDTH + 0.5) / (2 * half * aspect);
    let look = -depth + 0.1;
    let lift = 2.4;
    let distance = Math.max(fitWidth, 10);
    if (phase === "street") {
      look = 0.5;
      lift = 3;
      distance = Math.max(fitWidth + 0.8, 12);
    } else if (phase === "bottom") {
      const tall = height + 3.4;
      look = -height / 2 + 1.5;
      lift = 3;
      distance = Math.max(fitWidth + 1.5, tall / (2 * half * 0.94));
    } else if (phase !== "digging" && phase !== "hung") {
      look = -depth + 0.4;
    } else {
      look = -depth - 0.3;
    }
    const speed = holding ? 10 : 4;
    const y = ease(cam.userData.look ?? look, look, speed);
    const up = ease(cam.userData.lift ?? lift, lift, 4);
    const z = ease(cam.userData.distance ?? distance, distance, 4);
    Object.assign(cam.userData, { look: y, lift: up, distance: z });
    cam.position.set(0, y + up, z + FRONT);
    cam.lookAt(0, y, 0);

    // 돌려 보기
    if (!spin.current.dragging && phase !== "bottom" && phase !== "street") spin.current.target = 0;
    cake.current!.rotation.y = ease(cake.current!.rotation.y, spin.current.target, 9);

    // 파낸 만큼 흙 채움을 줄임
    fill.current!.children.forEach((child, i) => {
      const band = bands[i]!;
      const top = Math.max(band.top, depth);
      const h = band.top + band.h - top;
      child.visible = h > 0.001;
      child.scale.y = Math.max(h, 0.001);
      child.position.y = -top - h / 2;
    });

    // 삽
    const tool = shovel.current!;
    tool.visible = phase === "street" || phase === "digging" || phase === "hung";
    const swing = holding && !reducedMotion ? Math.sin(clock.elapsedTime * 13) : 0;
    tool.position.y = -depth + 0.25 + Math.max(0, swing) * 0.45;
    tool.rotation.z = -0.35 - swing * 0.12;

    // 간판
    plan.stops.forEach((stop, i) => {
      const g = signs.current[i];
      if (!g) return;
      const current = i === hung;
      const isHung = i < hung;
      g.visible = isHung || (current && depth > stop.depth - 1.2);
      if (!g.visible) return;
      const inHand = current && (phase === "pulled" || phase === "cleaned" || phase === "flipped");
      const pose = isHung
        ? { x: 0, y: -stop.depth + 0.75, z: FRONT - HOLE_DEPTH + 0.12, ry: 0, rz: 0, s: 1 }
        : inHand
          ? { x: 0, y: -stop.depth + 0.95, z: FRONT + 1.6, ry: phase === "flipped" ? Math.PI : 0, rz: 0, s: 1.3 }
          : { x: -0.1, y: -stop.depth + 0.12, z: FRONT - 0.75, ry: 0.15, rz: 0.22, s: 1 };
      if (!g.userData.placed) {
        g.userData.placed = true;
        g.position.set(pose.x, pose.y, pose.z);
        g.rotation.set(0, pose.ry, pose.rz);
        g.scale.setScalar(pose.s);
        return;
      }
      g.position.set(ease(g.position.x, pose.x), ease(g.position.y, pose.y), ease(g.position.z, pose.z));
      g.rotation.set(0, ease(g.rotation.y, pose.ry), ease(g.rotation.z, pose.rz));
      g.scale.setScalar(ease(g.scale.x, pose.s));
    });

    // 튀는 흙
    const mesh = chunks.current;
    if (mesh) {
      mesh.visible = holding && !reducedMotion;
      if (mesh.visible) {
        for (let i = 0; i < CHUNKS; i++) {
          const t = (clock.elapsedTime * 1.7 + i / CHUNKS) % 1;
          const angle = i * 2.4;
          dummy.position.set(
            Math.cos(angle) * t * 1.3 + 0.3,
            -depth + 3.2 * t - 3.6 * t * t + 0.1,
            FRONT - 0.7 + Math.sin(angle) * t * 0.9,
          );
          dummy.rotation.set(t * 6 + i, i, 0);
          dummy.scale.setScalar(0.07 + (i % 4) * 0.035);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 파는 동안 초당 24장에 못 미치면 평면 화면으로 전환
    if (holding) {
      const p = pace.current;
      p.frames++;
      if (p.frames > 10) p.time += rawDelta;
      if (p.frames === 70) {
        if (p.time / 60 > 1 / 24 && !new URLSearchParams(location.search).has("view")) onSlow();
        p.frames = 0;
        p.time = 0;
      }
    } else {
      pace.current = { frames: 0, time: 0 };
    }

    if (first.current) {
      first.current = false;
      onReady();
      moving = true;
    }
    if (moving) invalidate();
  });

  return (
    <group ref={cake}>
      {bands.map(({ top, h, color }) => (
        <group key={top} position-y={-top - h / 2}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[(side * (WIDTH - SIDE)) / 2, 0, 0]}>
              <boxGeometry args={[SIDE, h, DEPTH]} />
              <meshLambertMaterial color={color} />
            </mesh>
          ))}
          <mesh position-z={-HOLE_DEPTH / 2}>
            <boxGeometry args={[HOLE, h, DEPTH - HOLE_DEPTH]} />
            <meshLambertMaterial color={INSIDE} />
          </mesh>
        </group>
      ))}
      <group ref={fill}>
        {bands.map(({ top, color }) => (
          <mesh key={top} position-z={FRONT - HOLE_DEPTH / 2}>
            <boxGeometry args={[HOLE, 1, HOLE_DEPTH]} />
            <meshLambertMaterial color={color} />
          </mesh>
        ))}
      </group>
      <Pavement />
      <Building shop={shop} fonts={fonts} position={[0, 0.12, FRONT - HOLE_DEPTH - 1.35]} />
      <YearMarks plan={plan} fonts={fonts} />
      <Props plan={plan} x={(WIDTH - SIDE) / 2} z={FRONT} />
      <group ref={shovel} position={[1.05, 0.3, FRONT - 0.5]} scale={0.72}>
        <mesh position-y={1.15}>
          <cylinderGeometry args={[0.05, 0.05, 1.7, 8]} />
          <meshLambertMaterial color="#e8d3a4" />
        </mesh>
        <mesh position-y={2}>
          <boxGeometry args={[0.42, 0.09, 0.09]} />
          <meshLambertMaterial color="#1b1916" />
        </mesh>
        <mesh position-y={0.1}>
          <boxGeometry args={[0.46, 0.62, 0.07]} />
          <meshLambertMaterial color="#aeb4b8" />
        </mesh>
      </group>
      {plan.stops.map((stop, i) => (
        <Sign
          key={stop.find.permitId}
          ref={(g) => {
            signs.current[i] = g;
          }}
          index={i}
          stop={stop}
          store={store}
          fonts={fonts}
          onRub={onRub}
        />
      ))}
      <instancedMesh ref={chunks} args={[undefined, undefined, CHUNKS]} frustumCulled={false} visible={false}>
        <boxGeometry />
        <meshLambertMaterial color="#6b4022" />
      </instancedMesh>
    </group>
  );
}

const dummy = new Object3D();

function Sign({
  ref,
  index,
  stop,
  store,
  fonts,
  onRub,
}: {
  ref: (g: Group | null) => void;
  index: number;
  stop: DigViewProps["plan"]["stops"][number];
  store: DigViewProps["store"];
  fonts: Fonts;
  onRub: DigViewProps["onRub"];
}) {
  const invalidate = useThree((s) => s.invalidate);
  const dirtMesh = useRef<Mesh>(null);
  const [front, back, dirt] = useMemo(
    () => [signFront(stop.find, fonts), signBack(stop.find, fonts), dirtLayer()] as const,
    [stop, fonts],
  );
  useEffect(
    () => () => {
      front.dispose();
      back.dispose();
      dirt.map.dispose();
    },
    [front, back, dirt],
  );

  useFrame(() => {
    const { phase, hung } = store.get();
    const dirty = index > hung || (index === hung && ["street", "digging", "stuck", "pulled", "hung"].includes(phase));
    if (dirtMesh.current) dirtMesh.current.visible = dirty;
  });

  const rub = (e: ThreeEvent<PointerEvent>) => {
    if (!e.uv || store.get().phase !== "pulled") return;
    e.stopPropagation();
    dirt.erase(e.uv.x, 1 - e.uv.y);
    onRub(e.uv.x, 1 - e.uv.y);
    invalidate();
  };

  return (
    <group ref={ref} visible={false}>
      <mesh>
        <boxGeometry args={[SIGN_W, SIGN_H, 0.14]} />
        <meshLambertMaterial color="#5c5a54" />
      </mesh>
      <mesh position-z={0.075}>
        <planeGeometry args={[SIGN_W * 0.97, SIGN_H * 0.94]} />
        <meshBasicMaterial map={front} />
      </mesh>
      <mesh position-z={-0.075} rotation-y={Math.PI}>
        <planeGeometry args={[SIGN_W * 0.97, SIGN_H * 0.94]} />
        <meshBasicMaterial map={back} />
      </mesh>
      <mesh ref={dirtMesh} position-z={0.085} onPointerMove={rub} onPointerDown={rub}>
        <planeGeometry args={[SIGN_W, SIGN_H]} />
        <meshBasicMaterial map={dirt.map} transparent />
      </mesh>
    </group>
  );
}

function Pavement() {
  const slab = (x: number, z: number, w: number, d: number) => (
    <mesh position={[x, 0.06, z]}>
      <boxGeometry args={[w, 0.12, d]} />
      <meshLambertMaterial color="#a9a69e" />
    </mesh>
  );
  return (
    <>
      {slab(-(WIDTH - SIDE) / 2, 0, SIDE, DEPTH)}
      {slab((WIDTH - SIDE) / 2, 0, SIDE, DEPTH)}
      {slab(0, -HOLE_DEPTH / 2, HOLE, DEPTH - HOLE_DEPTH)}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (HOLE / 2 + 0.55), 0.12, FRONT - 0.5]}>
          <mesh position-y={0.28}>
            <coneGeometry args={[0.2, 0.56, 12]} />
            <meshLambertMaterial color="#c22d20" />
          </mesh>
          <mesh position-y={0.02}>
            <boxGeometry args={[0.5, 0.05, 0.5]} />
            <meshLambertMaterial color="#1b1916" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function YearMarks({ plan, fonts }: { plan: DigViewProps["plan"]; fonts: Fonts }) {
  const marks = useMemo(() => {
    const list = [];
    for (let year = 2020; year >= 1950; year -= 10) {
      const depth = depthAt(plan, `${year}-01-01`);
      if (depth !== null) list.push({ year, depth, map: label(String(year), fonts, "year") });
    }
    return list;
  }, [plan, fonts]);
  useEffect(() => () => marks.forEach((m) => m.map.dispose()), [marks]);

  return marks.map(({ year, depth, map }) => (
    <group key={year} position={[-(WIDTH - SIDE) / 2, -depth, FRONT + 0.01]}>
      <mesh position-y={0.3}>
        <planeGeometry args={[0.9, 0.39]} />
        <meshBasicMaterial map={map} transparent />
      </mesh>
      <mesh>
        <planeGeometry args={[SIDE, 0.04]} />
        <meshBasicMaterial color="#fbf7ec" />
      </mesh>
    </group>
  ));
}
