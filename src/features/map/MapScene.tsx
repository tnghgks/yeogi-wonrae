"use client";

import { useEffect, useRef, useState } from "react";
import seoul from "../../../data/map/seoul.json";
import type { MapPin } from "@/lib/map/pins";
import type { District, Zone } from "@/lib/map/schema";
import { createMap, type MapHandle, type Selection } from "./scene";
import styles from "./SeoulMap.module.css";

const TAP_SLOP = 8;

type Props = {
  pins: MapPin[];
  footPx: number;
  selection: Selection;
  mark: { code: string; label: string } | null;
  reducedMotion: boolean;
  onSelect: (selection: Selection) => void;
  onFail: () => void;
};

export function MapScene({ pins, footPx, selection, mark, reducedMotion, onSelect, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle | null>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const [hovered, setHovered] = useState<Zone | null>(null);

  useEffect(() => {
    try {
      map.current = createMap(host.current!, {
        districts: seoul.districts as District[],
        pins,
        footPx,
        marks: marks.current!,
        reducedMotion,
        onSelect,
        onHover: setHovered,
      });
    } catch {
      onFail();
    }
    return () => {
      map.current?.dispose();
      map.current = null;
    };
  }, [pins, footPx, reducedMotion, onSelect, onFail]);

  useEffect(() => map.current?.show(selection), [selection, pins, footPx, reducedMotion]);

  const spot = (e: React.PointerEvent) => {
    const box = host.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  return (
    <div className={styles.scene} aria-hidden="true">
      <div
        ref={host}
        className={styles.canvas}
        onPointerDown={(e) => {
          down.current = spot(e);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") map.current?.hover(spot(e).x, spot(e).y);
        }}
        onPointerLeave={() => map.current?.leave()}
        onPointerUp={(e) => {
          const at = spot(e);
          const from = down.current;
          down.current = null;
          if (from && Math.hypot(at.x - from.x, at.y - from.y) < TAP_SLOP) map.current?.tap(at.x, at.y);
        }}
      />
      <div ref={marks} className={styles.marks}>
        {mark && (
          <span key={mark.code} data-code={mark.code} hidden>
            <b className={styles.flag}>{mark.label}</b>
          </span>
        )}
        {hovered && hovered.code !== mark?.code && (
          <span key={hovered.code} data-code={hovered.code} hidden>
            <b className={styles.name}>{hovered.name}</b>
          </span>
        )}
      </div>
    </div>
  );
}
