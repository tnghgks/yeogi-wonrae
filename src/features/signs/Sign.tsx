"use client";

import { useEffect, useRef } from "react";
import { type SignSpec, STYLES } from "./design";
import { loadFonts } from "./fonts";
import { paintSign } from "./paint";
import styles from "./Sign.module.css";

// 크기 1의 화면 길이는 --unit으로 지정
export function Sign({ spec }: { spec: SignSpec }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    let alive = true;
    // 보일 때 그려서 간판이 많아도 가볍게
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const fonts = await loadFonts(spec.lines.map((l) => l.text).join(""), [STYLES[spec.design].font]);
        if (!alive) return;
        const u = (el.clientWidth * Math.min(3, devicePixelRatio)) / spec.w;
        el.width = Math.round(spec.w * u);
        el.height = Math.round(spec.h * u);
        paintSign(el.getContext("2d")!, spec, fonts, u);
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [spec]);

  return (
    <canvas
      ref={canvas}
      className={styles.sign}
      aria-hidden="true"
      style={{
        width: `calc(var(--unit) * ${spec.w})`,
        aspectRatio: `${spec.w} / ${spec.h}`,
        borderRadius: `calc(var(--unit) * ${spec.round})`,
      }}
    />
  );
}
