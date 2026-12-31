"use client";

import { useEffect, useMemo } from "react";
import { type Fonts, label } from "./textures";
import type { DigViewProps } from "./types";

const WALLS = ["#efe6d0", "#b5563c", "#d9d5ca", "#6f8f86"];
const AWNINGS = ["#c22d20", "#1b1916", "#0a4a9c"];

// 가게 주소마다 항상 같은 모양이 나오도록 이름에서 숫자 생성
function hash(text: string): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return h;
}

export function Building({
  shop,
  fonts,
  position,
}: {
  shop: DigViewProps["shop"];
  fonts: Fonts;
  position: [number, number, number];
}) {
  const seed = hash(shop.slug);
  const name = useMemo(() => label(shop.name, fonts, "shop"), [shop.name, fonts]);
  useEffect(() => () => name.dispose(), [name]);
  const floors = 1 + (seed % 2);
  const height = 1.75 + (floors - 1) * 1.25;
  const wall = WALLS[(seed >> 2) % WALLS.length]!;

  return (
    <group position={position}>
      <mesh position-y={height / 2}>
        <boxGeometry args={[3.9, height, 2]} />
        <meshLambertMaterial color={wall} />
      </mesh>
      <mesh position-y={height + 0.06}>
        <boxGeometry args={[4.1, 0.12, 2.2]} />
        <meshLambertMaterial color="#1b1916" />
      </mesh>
      <mesh position={[0, 1.42, 1.08]}>
        <boxGeometry args={[3.7, 0.62, 0.14]} />
        <meshLambertMaterial color="#0a4a9c" />
      </mesh>
      <mesh position={[0, 1.42, 1.16]}>
        <planeGeometry args={[2.95, 0.61]} />
        <meshBasicMaterial map={name} />
      </mesh>
      <mesh position={[0, 1, 1.25]} rotation-x={0.45}>
        <boxGeometry args={[3.7, 0.06, 0.55]} />
        <meshLambertMaterial color={AWNINGS[(seed >> 4) % AWNINGS.length]} />
      </mesh>
      <mesh position={[1.1, 0.48, 1.01]}>
        <boxGeometry args={[0.7, 0.96, 0.06]} />
        <meshLambertMaterial color="#1b1916" />
      </mesh>
      <mesh position={[-0.6, 0.55, 1.01]}>
        <boxGeometry args={[2.1, 0.62, 0.06]} />
        <meshLambertMaterial color="#cfe0e4" />
      </mesh>
      {floors > 1 &&
        [-1.15, 0, 1.15].map((x) => (
          <mesh key={x} position={[x, 2.35, 1.01]}>
            <boxGeometry args={[0.8, 0.6, 0.06]} />
            <meshLambertMaterial color="#cfe0e4" />
          </mesh>
        ))}
      <mesh position={[(seed >> 6) % 2 ? 1.2 : -1.2, height + 0.37, -0.3]}>
        {(seed >> 7) % 2 ? <cylinderGeometry args={[0.35, 0.35, 0.5, 12]} /> : <boxGeometry args={[0.7, 0.45, 0.5]} />}
        <meshLambertMaterial color="#8fa3a8" />
      </mesh>
    </group>
  );
}
