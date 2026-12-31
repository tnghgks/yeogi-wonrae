"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import stage from "@/features/shell/Stage.module.css";
import { hasWebGL, useReducedMotion } from "@/features/shell/device";
import type { MapArea, MapPin } from "@/lib/map/pins";
import type { Selection } from "./scene";
import styles from "./SeoulMap.module.css";

const MapScene = dynamic(() => import("./MapScene").then((m) => m.MapScene), { ssr: false });

const FOOT_PX = 200;
const WHOLE: Selection = { district: null, dong: null, pin: null };

// 가게를 보고 돌아왔을 때 보던 자리부터 이어 보기
let remembered = WHOLE;

type Props = {
  title: string;
  pins: MapPin[];
  // 가게가 가장 많은 구
  area: MapArea;
  listPath: string;
  source: ReactNode;
};

export function SeoulMap({ title, pins, area, listPath, source }: Props) {
  const [selection, setSelection] = useState(() => remembered);
  const [mode, setMode] = useState<"loading" | "3d" | "2d">("loading");
  const reducedMotion = useReducedMotion();
  const { district, dong, pin } = selection;

  const select = useCallback((next: Selection) => {
    remembered = next;
    setSelection(next);
  }, []);
  const onFail = useCallback(() => setMode("2d"), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에서만 알 수 있는 값
    setMode(new URLSearchParams(location.search).get("view") === "2d" || !hasWebGL() ? "2d" : "3d");
  }, []);

  const back = useMemo<Selection>(() => {
    if (selection.pin) return { ...selection, pin: null };
    return selection.dong ? { ...selection, dong: null } : WHOLE;
  }, [selection]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") select(back);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [select, back]);

  const zone = dong ?? district;
  const count = pins.filter((p) => (dong ? p.dong === dong.code : p.district === district?.code)).length;

  return (
    <div className={stage.screen} data-screen>
      {mode === "3d" && (
        <MapScene
          pins={pins}
          footPx={FOOT_PX}
          selection={selection}
          mark={district ? null : { code: area.code, label: `${area.count}` }}
          reducedMotion={reducedMotion}
          onSelect={select}
          onFail={onFail}
        />
      )}
      <div className={`${stage.over} ${styles.over}`}>
        <nav className={stage.nav}>
          {zone ? (
            <button type="button" onClick={() => select(back)}>
              {pin ? dong!.name : dong ? district!.name : "서울"}
            </button>
          ) : (
            <Link href={listPath}>목록</Link>
          )}
          <Link href="/museum">박물관</Link>
        </nav>
        <div className={`${stage.foot} ${styles.foot}`}>
          <h1 className={zone ? stage.unseen : stage.title}>{title}</h1>
          {zone && <h2 className={stage.title}>{pin ? pin.name : zone.name}</h2>}
          <p className={stage.line} role="status">
            {pin || !zone ? (
              <>
                <span>{pin ? `AI ${pin.pickCount}곳 추천` : `맛집 ${pins.length}곳`}</span>
                {source}
              </>
            ) : (
              <span>{guide(count, dong !== null)}</span>
            )}
          </p>
          {pin && (
            <Link href={pin.path} className={stage.action}>
              여기 파 보기
            </Link>
          )}
          {!zone &&
            (mode === "2d" ? (
              <Link href={listPath} className={stage.action}>
                {area.name} 맛집 보기
              </Link>
            ) : (
              <button
                type="button"
                className={`${stage.action} needs-js`}
                onClick={() => select({ ...WHOLE, district: area })}
              >
                {area.name}부터 보기
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

function guide(count: number, inDong: boolean): string {
  if (count === 0) return "아직 찾아본 맛집이 없어요";
  return inDong ? `맛집 ${count}곳, 핀을 눌러 보세요` : `맛집 ${count}곳, 동네를 눌러 보세요`;
}
