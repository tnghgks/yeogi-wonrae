"use client";

import { depthAt } from "./layout";
import type { DigViewProps } from "./types";

const HOLES = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * 0.17, Math.sin((i * Math.PI) / 3) * 0.17]);

const dark = <meshLambertMaterial color="#1b1916" />;

// 시대를 떠올리게 하는 상상 소품. 실제 출토품 아님
const ITEMS = [
  {
    date: "1982-01-01",
    node: (
      <group rotation-x={0.25}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.32, 0.32, 0.34, 20]} />
          <meshLambertMaterial color="#38332e" />
        </mesh>
        {[[0, 0], ...HOLES].map(([x, y]) => (
          <mesh key={`${x},${y}`} position={[x!, y!, 0.175]}>
            <circleGeometry args={[0.045, 10]} />
            <meshBasicMaterial color="#0d0b09" />
          </mesh>
        ))}
      </group>
    ),
  },
  {
    date: "1991-01-01",
    node: (
      <group>
        <mesh>
          <boxGeometry args={[0.8, 0.5, 0.12]} />
          <meshLambertMaterial color="#e8e2d0" />
        </mesh>
        <mesh position={[0, 0.03, 0.065]}>
          <planeGeometry args={[0.66, 0.28]} />
          <meshBasicMaterial color="#c22d20" />
        </mesh>
        {[-0.17, 0.17].map((x) => (
          <mesh key={x} position={[x, 0.03, 0.07]}>
            <circleGeometry args={[0.09, 16]} />
            {dark}
          </mesh>
        ))}
      </group>
    ),
  },
  {
    date: "1997-01-01",
    node: (
      <group>
        <mesh>
          <boxGeometry args={[0.62, 0.4, 0.18]} />
          {dark}
        </mesh>
        <mesh position={[0, 0.06, 0.095]}>
          <planeGeometry args={[0.46, 0.14]} />
          <meshBasicMaterial color="#9fb58a" />
        </mesh>
      </group>
    ),
  },
  {
    date: "2005-01-01",
    node: (
      <group>
        <mesh>
          <boxGeometry args={[0.38, 0.66, 0.1]} />
          <meshLambertMaterial color="#fbf7ec" />
        </mesh>
        <mesh position={[0, 0.16, 0.055]}>
          <planeGeometry args={[0.28, 0.2]} />
          <meshBasicMaterial color="#7f9aa3" />
        </mesh>
        <mesh position={[0, -0.13, 0.055]}>
          <ringGeometry args={[0.05, 0.12, 20]} />
          <meshBasicMaterial color="#b9b4a6" />
        </mesh>
      </group>
    ),
  },
];

export function Props({ plan, x, z }: { plan: DigViewProps["plan"]; x: number; z: number }) {
  return ITEMS.map(({ date, node }, i) => {
    const depth = depthAt(plan, date);
    if (depth === null || depth < 0.8) return null;
    return (
      <group key={date} position={[x, -depth, z]} rotation-z={i % 2 ? 0.3 : -0.25}>
        {node}
      </group>
    );
  });
}
