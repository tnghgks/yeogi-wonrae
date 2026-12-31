"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useSyncExternalStore } from "react";
import type { SignSpec } from "@/features/signs/design";
import { Sign } from "@/features/signs/Sign";
import { seeded } from "@/lib/random";
import styles from "./DigFallback.module.css";
import { dirtCanvas } from "./dirt";
import { activeIndex } from "./machine";
import type { DigViewProps } from "./types";

export function DigFallback({ shop, plan, store, onRub }: DigViewProps) {
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const { phase, depth } = state;
  const index = activeIndex(state);
  const active = phase === "found" || phase === "clean" ? plan.stops[index] : undefined;

  return (
    <div
      className={styles.view}
      data-whole={phase === "bottom"}
      style={{ "--depth": depth, "--bottom": plan.bottom } as CSSProperties}
      aria-hidden="true"
    >
      <div className={styles.world}>
        <div className={styles.shop}>{shop.name}</div>
        <div className={styles.ground}>
          <div className={styles.hole} />
          {plan.stops.slice(0, index).map((s) => (
            <div key={s.find.permitId} className={styles.hung} style={{ "--at": s.depth } as CSSProperties}>
              <Sign spec={s.sign} />
            </div>
          ))}
        </div>
      </div>
      <div className={styles.shade} style={{ opacity: phase === "bottom" ? 0 : Math.min(0.7, depth / 5) }} />
      {active && (
        <div key={active.find.permitId} className={styles.hand}>
          <InHand spec={active.sign} clean={phase === "clean"} onRub={onRub} />
        </div>
      )}
    </div>
  );
}

function InHand({ spec, clean, onRub }: { spec: SignSpec; clean: boolean } & Pick<DigViewProps, "onRub">) {
  const board = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const dirt = useRef<ReturnType<typeof dirtCanvas> | null>(null);
  // 처음부터 닦여 있으면 털기 동작 없이 표시
  const wasDirty = useRef(!clean);

  useEffect(() => {
    if (!wasDirty.current) return;
    dirt.current = dirtCanvas(spec, seeded(spec.id));
    const { el } = dirt.current;
    board.current!.append(el);
    return () => {
      clearTimeout(rest.current);
      el.remove();
    };
  }, [spec]);

  const rub = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [u, v] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    dirt.current?.wipe(u, v);
    const { style } = board.current!;
    style.rotate = `${Math.max(-12, Math.min(12, -e.movementX * 0.8))}deg`;
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => (style.rotate = ""), 90);
    onRub(u, v);
  };

  return (
    // 기울어도 문지르는 위치가 밀리지 않도록 바깥에서 받음
    <div className={styles.grip} onPointerMove={clean ? undefined : rub}>
      <div ref={board} className={styles.sign} data-clean={clean}>
        <Sign spec={spec} />
      </div>
    </div>
  );
}
