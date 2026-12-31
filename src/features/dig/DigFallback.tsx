"use client";

import { type CSSProperties, type PointerEvent, useSyncExternalStore } from "react";
import { Sign } from "@/features/signs/Sign";
import styles from "./DigFallback.module.css";
import { activeIndex } from "./machine";
import type { DigViewProps } from "./types";

export function DigFallback({ shop, plan, store, onRub }: DigViewProps) {
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const { phase, depth } = state;
  const index = activeIndex(state);
  const active = phase === "found" || phase === "clean" ? plan.stops[index] : undefined;

  const rub = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onRub((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };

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
              <Sign find={s.find} />
            </div>
          ))}
        </div>
      </div>
      <div className={styles.shade} style={{ opacity: phase === "bottom" ? 0 : Math.min(0.7, depth / 5) }} />
      {active && (
        <div key={active.find.permitId} className={styles.hand}>
          <div onPointerMove={rub}>
            <Sign find={active.find} dirty={phase === "found"} />
          </div>
        </div>
      )}
    </div>
  );
}
