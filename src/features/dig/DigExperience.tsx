"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type SharePayload, useShare } from "@/features/share/useShare";
import { periodOf } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import { hasWebGL, useReducedMotion } from "@/features/shell/device";
import stage from "@/features/shell/Stage.module.css";
import { careerOf, placeOf } from "./caption";
import styles from "./DigExperience.module.css";
import { DigFallback } from "./DigFallback";
import { planDig, yearAt } from "./layout";
import { activeIndex, canDig, digKey, type Phase } from "./machine";
import { createRub } from "./rub";
import { createDigStore } from "./store";
import { summaryOf, verdictOf } from "./verdict";

const DigScene = dynamic(() => import("./DigScene").then((m) => m.DigScene), { ssr: false });

const YEAR_FROM = 2.6;
const DARK_FROM = 2.9;

const ACTIONS: Record<Phase, string> = {
  street: "꾹 눌러 파기",
  digging: "꾹 눌러 파기",
  found: "문질러서 털기",
  clean: "더 파기",
  bottom: "공유",
};

type Props = {
  shop: Pick<Shop, "slug" | "region" | "name" | "openedOn" | "finds" | "permitsAsOf">;
  pickCount: number;
  source: ReactNode;
  region: { name: string; path: string };
  nextPath: string;
  share: SharePayload;
  // 기록과 출처. 자바스크립트가 없으면 그대로 펼쳐 보임
  children: ReactNode;
};

export function DigExperience({ shop, pickCount, source, region, nextPath, share, children }: Props) {
  const [plan] = useState(() => planDig(shop, shop.permitsAsOf));
  const [store] = useState(() => createDigStore(plan, digKey(shop)));
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [mode, setMode] = useState<"loading" | "3d" | "2d">("loading");
  const [drawn, setDrawn] = useState(false);
  const reducedMotion = useReducedMotion();
  const sheet = useRef<HTMLDialogElement>(null);
  const rub = useRef<{ sign: number; at: ReturnType<typeof createRub> } | null>(null);

  useEffect(() => {
    store.restore();
    const forced = new URLSearchParams(location.search).get("view");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에서만 알 수 있는 값
    setMode(forced === "2d" || !hasWebGL() ? "2d" : "3d");
    addEventListener("blur", store.release);
    document.addEventListener("visibilitychange", store.release);
    return () => {
      store.stop();
      removeEventListener("blur", store.release);
      document.removeEventListener("visibilitychange", store.release);
    };
  }, [store]);

  const { phase, depth } = state;
  const done = phase === "bottom";

  // 다 파기 전에는 옛 가게 기록을 접어 둠
  useEffect(() => {
    const records = sheet.current?.querySelector("details");
    if (records) records.open = done;
  }, [done]);

  const onRub = useCallback(
    (u: number, v: number) => {
      const { phase, hung } = store.get();
      if (phase !== "found") return;
      if (rub.current?.sign !== hung) rub.current = { sign: hung, at: createRub(plan.stops[hung]!.sign) };
      if (rub.current.at(u, v)) {
        rub.current = null;
        store.dispatch({ type: "clean" });
      }
    },
    [store, plan],
  );
  const onReady = useCallback(() => setDrawn(true), []);
  const onFail = useCallback(() => setMode("2d"), []);

  const view = { shop, plan, store, reducedMotion, onRub };
  const find = phase === "clean" ? plan.stops[activeIndex(state)]!.find : null;
  const period = find && periodOf(find);
  const year = period ?? (done || depth < YEAR_FROM ? null : String(yearAt(plan, depth)));
  const openSheet = () => sheet.current?.showModal();

  return (
    <>
      <div
        className={stage.screen}
        data-screen
        data-phase={phase}
        data-mode={mode}
        data-dark={depth > DARK_FROM}
        data-dug={depth > 0}
      >
        {mode === "3d" && <DigScene {...view} onReady={onReady} onFail={onFail} />}
        {mode === "2d" && <DigFallback {...view} />}

        <div className={stage.over}>
          <nav className={stage.nav}>
            <Link href={region.path}>{region.name}</Link>
            <Link href="/museum">박물관</Link>
          </nav>

          <p className={styles.year} data-on={year !== null} data-long={period !== null && period.length > 4} aria-hidden="true">
            {year}
          </p>

          <div className={stage.foot}>
            <h1 className={phase === "street" ? stage.title : stage.unseen}>{shop.name}</h1>
            {phase === "street" && (
              <p className={stage.line}>
                <button type="button" className="needs-js" onClick={openSheet}>
                  AI {pickCount}곳 추천
                </button>
                {source}
              </p>
            )}
            {find && (
              <div key={find.permitId} className={styles.caption}>
                <p>{careerOf(find)}</p>
                <p className={stage.line}>{placeOf(find)}</p>
              </div>
            )}
            {done && (
              <>
                <p className={`${stage.title} ${styles.verdict}`}>{verdictOf(shop)}</p>
                <p className={stage.line}>
                  <span>{summaryOf(shop)}</span>
                  <button type="button" onClick={openSheet}>
                    기록과 출처
                  </button>
                </p>
              </>
            )}
            <p className={stage.unseen} role="status">
              {phase === "found" && "간판을 찾았어요. 흙을 털어 보세요."}
              {find && `${find.name}, ${period}. ${careerOf(find)}. ${placeOf(find)}`}
            </p>
            <Action store={store} phase={phase} ready={mode === "2d" || drawn} share={share} />
            {done && (
              <Link href={nextPath} className={styles.next}>
                다음 맛집
              </Link>
            )}
          </div>
        </div>
      </div>

      <dialog
        ref={sheet}
        className={styles.sheet}
        data-sheet
        aria-label={`${shop.name} 기록과 출처`}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={styles.paper}>
          {children}
          <div className={`${styles.close} needs-js`}>
            {done && (
              <button
                type="button"
                onClick={() => {
                  sheet.current?.close();
                  store.dispatch({ type: "reset" });
                }}
              >
                다시 파기
              </button>
            )}
            <button type="button" onClick={() => sheet.current?.close()}>
              닫기
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

type ActionProps = {
  store: ReturnType<typeof createDigStore>;
  phase: Phase;
  ready: boolean;
  share: SharePayload;
};

function Action({ store, phase, ready, share }: ActionProps) {
  const { share: send, result } = useShare(share);
  // 파다가 손을 뗀 것을 다음 단계의 누르기로 세지 않음
  const began = useRef<Phase | null>(null);
  const label = store.auto && phase === "digging" ? "쭉 파고 있어요" : ACTIONS[phase];

  return (
    <button
      type="button"
      className={`${stage.action} needs-js`}
      disabled={!ready}
      onPointerDown={(e) => {
        began.current = phase;
        if (e.button === 0) store.press();
      }}
      onPointerUp={store.release}
      onPointerLeave={store.release}
      onPointerCancel={store.release}
      onBlur={store.release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        if (e.repeat || canDig(phase)) e.preventDefault();
        if (!e.repeat) store.press();
      }}
      onKeyUp={store.release}
      onClick={(e) => {
        const byPointer = e.detail > 0;
        if (byPointer && began.current !== phase) return;
        if (phase === "found") store.dispatch({ type: "clean" });
        else if (phase === "bottom") void send();
        else if (store.auto) store.press();
        // 화면 낭독기처럼 누르고 있을 수 없으면 다음 간판까지 한 번에
        else if (!byPointer) store.dispatch({ type: "dig", by: Infinity });
      }}
    >
      {ready ? (result ?? label) : "땅을 준비하고 있어요"}
    </button>
  );
}
