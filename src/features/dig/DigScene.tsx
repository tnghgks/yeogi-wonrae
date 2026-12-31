"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { STYLES } from "@/features/signs/design";
import { loadFonts } from "@/features/signs/fonts";
import styles from "./DigScene.module.css";
import { createScene, type DigSceneHandle } from "./scene";
import type { DigViewProps } from "./types";

const RUB_STEP = 14;

type Props = DigViewProps & { onReady: () => void; onFail: () => void };

export function DigScene({ shop, plan, store, reducedMotion, onRub, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<DigSceneHandle | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const forced = new URLSearchParams(location.search).has("view");
    const text = [shop.name, ...plan.stops.map((s) => s.find.name)].join("");
    const used = plan.stops.map((s) => STYLES[s.sign.design].font);
    loadFonts(text, ["body", ...used]).then((fonts) => {
      if (!alive) return;
      try {
        const onSlow = forced ? () => {} : onFail;
        scene.current = createScene(host.current!, { shop, plan, store, reducedMotion, fonts, onSlow });
        setReady(true);
        onReady();
      } catch {
        onFail();
      }
    });
    return () => {
      alive = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [shop, plan, store, reducedMotion, onReady, onFail]);

  function move(e: PointerEvent) {
    const now = { x: e.clientX, y: e.clientY };
    const rubbing = store.get().phase === "found";
    if (rubbing) {
      const box = e.currentTarget.getBoundingClientRect();
      const start = from.current ?? now;
      const steps = Math.max(1, Math.ceil(Math.hypot(now.x - start.x, now.y - start.y) / RUB_STEP));
      for (let i = 1; i <= steps; i++) {
        const x = start.x + ((now.x - start.x) * i) / steps - box.left;
        const y = start.y + ((now.y - start.y) * i) / steps - box.top;
        const at = scene.current?.rub(x, y);
        if (at) onRub(...at);
      }
    } else if (from.current && e.buttons > 0) {
      scene.current?.turn(now.x - from.current.x);
    }
    from.current = rubbing || e.buttons > 0 ? now : null;
  }

  function end() {
    from.current = null;
    scene.current?.settle();
  }

  return (
    <div
      ref={host}
      className={styles.scene}
      data-ready={ready}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
