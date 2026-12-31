"use client";

import { type PointerEvent, useSyncExternalStore } from "react";
import { duration, yearOf } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";
import { eraOf } from "@/features/strata/layout";
import signs from "@/features/strata/Strata.module.css";
import styles from "./DigFallback.module.css";
import type { DigViewProps } from "./types";

const PX = 56;

export function DigFallback({ shop, plan, store, onRub }: DigViewProps) {
  const { phase, depth, hung } = useSyncExternalStore(store.subscribe, store.get, store.get);
  const active = plan.stops[hung];
  const inHand = phase === "pulled" || phase === "cleaned" || phase === "flipped";

  const rub = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onRub((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };

  return (
    <div className={styles.view} aria-hidden="true">
      <div className={styles.world} style={{ transform: `translateY(${-depth * PX}px)` }}>
        <div className={styles.shop}>{shop.name}</div>
        <div className={styles.ground} style={{ height: (plan.bottom + 12) * PX }}>
          <div className={styles.hole} style={{ height: depth * PX }} />
          {plan.stops.slice(0, hung).map((s) => (
            <Sign key={s.find.permitId} find={s.find} style={{ top: s.depth * PX - 76 }} />
          ))}
          {phase === "stuck" && active && (
            <Sign find={active.find} dirty style={{ top: active.depth * PX - 24, rotate: "-8deg" }} />
          )}
        </div>
      </div>
      {inHand && active && (
        <div
          key={active.find.permitId}
          className={styles.hand}
          style={{ touchAction: phase === "pulled" ? "none" : undefined }}
          onPointerMove={rub}
        >
          {phase === "flipped" ? (
            <div className={styles.back}>
              {yearOf(active.find.openedOn)}~{yearOf(active.find.closedOn)}
              <br />
              {duration(active.find.openedOn, active.find.closedOn)}
            </div>
          ) : (
            <Sign find={active.find} dirty={phase === "pulled"} />
          )}
        </div>
      )}
    </div>
  );
}

function Sign({ find, dirty, style }: { find: Find; dirty?: boolean; style?: React.CSSProperties }) {
  return (
    <div style={style} className={`${styles.sign} ${signs.sign} ${signs[eraOf(find.openedOn)]}`}>
      {dirty ? <span className={styles.dirt}>{find.name}</span> : find.name}
    </div>
  );
}
