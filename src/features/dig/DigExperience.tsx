"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ShareButton, type SharePayload } from "@/features/share/ShareButton";
import { duration, periodOf, RELATIONS } from "@/lib/shops/labels";
import type { Shop } from "@/lib/shops/schema";
import styles from "./DigExperience.module.css";
import { DigFallback } from "./DigFallback";
import { planDig, yearAt } from "./layout";
import { canDig, digKey, type DigState } from "./machine";
import { createRub } from "./rub";
import { createDigStore } from "./store";

const DigScene = dynamic(() => import("./DigScene").then((m) => m.DigScene), { ssr: false });

type Mode = "loading" | "3d" | "2d";

type Props = { shop: Shop; share: SharePayload; nextPath: string };

export function DigExperience({ shop, share, nextPath }: Props) {
  const [plan] = useState(() => planDig(shop, shop.permitsAsOf));
  const [store] = useState(() => createDigStore(plan, digKey(shop)));
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [mode, setMode] = useState<Mode>("loading");
  const [ready, setReady] = useState(false);
  const reducedMotion = useReducedMotion();
  const rub = useRef({ sign: -1, tracker: createRub() });

  useEffect(() => {
    store.restore();
    const forced = new URLSearchParams(location.search).get("view");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에서만 알 수 있는 값
    setMode(forced === "2d" || !hasWebGL() ? "2d" : "3d");
    const stop = () => store.release();
    addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [store]);

  const onRub = useCallback(
    (u: number, v: number) => {
      const { phase, hung } = store.get();
      if (phase !== "pulled") return;
      if (rub.current.sign !== hung) rub.current = { sign: hung, tracker: createRub() };
      if (rub.current.tracker.at(u, v)) {
        rub.current.sign = -1;
        store.dispatch({ type: "clean" });
      }
    },
    [store],
  );
  const useFlat = useCallback(() => setMode("2d"), []);
  const onReady = useCallback(() => setReady(true), []);

  const view = { shop, plan, store, reducedMotion, onRub };
  const year = yearAt(plan, state.depth);

  return (
    <div className={`${styles.stage} needs-js`} data-phase={state.phase} data-mode={mode}>
      <div className={styles.view}>
        {(mode !== "3d" || !ready) && <DigFallback {...view} />}
        {mode === "3d" && (
          <SceneBoundary onError={useFlat}>
            <DigScene {...view} onReady={onReady} onSlow={useFlat} />
          </SceneBoundary>
        )}
        <p className={styles.year} aria-hidden="true">
          {year}
        </p>
      </div>
      <div className={styles.panel}>
        <p className={styles.message} aria-live="polite">
          <Message shop={shop} plan={plan} state={state} />
        </p>
        <Controls store={store} state={state} share={share} nextPath={nextPath} />
      </div>
    </div>
  );
}

function Message({
  shop,
  plan,
  state,
}: {
  shop: Shop;
  plan: ReturnType<typeof planDig>;
  state: DigState;
}) {
  const stop = plan.stops[state.hung];
  switch (state.phase) {
    case "street":
      return <>{shop.name} 앞이에요. 땅을 파 볼까요?</>;
    case "digging":
      return stop && stop.emptyYears > 0 ? (
        <>{stop.emptyYears}년 동안 음식점 기록이 없는 땅이에요.</>
      ) : (
        <>과거로 내려가는 중이에요.</>
      );
    case "stuck":
      return <>뭔가 걸렸어요!</>;
    case "pulled":
      return <>흙투성이 간판이에요. 문질러서 털어 보세요.</>;
    case "cleaned":
      return <strong>{stop!.find.name}</strong>;
    case "flipped": {
      const { find } = stop!;
      return (
        <>
          <strong>
            {periodOf(find)}, {duration(find.openedOn, find.closedOn)}
          </strong>
          <br />
          {RELATIONS[find.relation]}예요.
        </>
      );
    }
    case "hung":
      return <>{plan.stops[state.hung - 1]!.find.name} 간판을 벽에 걸어 뒀어요. 더 파 볼까요?</>;
    case "bottom": {
      const total = shop.finds.length + shop.hiddenFindCount;
      if (total === 0) return <>바닥까지 파 봤는데, 더 오래된 음식점 기록은 안 나왔어요.</>;
      return (
        <>
          바닥이에요. 옛 음식점 {shop.finds.length}곳을 찾았어요.
          {shop.hiddenFindCount > 0 && ` 이 주소엔 ${shop.hiddenFindCount}곳이 더 묻혀 있어요.`}
        </>
      );
    }
  }
}

function Controls({
  store,
  state,
  share,
  nextPath,
}: { store: ReturnType<typeof createDigStore>; state: DigState } & Omit<Props, "shop">) {
  const box = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const { phase } = state;
  const group = canDig(phase) ? "dig" : phase;

  // 버튼이 바뀌어도 키보드 초점 유지
  useEffect(() => {
    if (hadFocus.current) box.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true });
  }, [group]);

  const step = (type: "pull" | "clean" | "flip" | "hang" | "reset", label: string) => (
    <button key={type} type="button" onClick={() => store.dispatch({ type })}>
      {label}
    </button>
  );

  return (
    <div
      ref={box}
      className={styles.controls}
      onFocus={() => (hadFocus.current = true)}
      onBlur={(e) => {
        if (e.relatedTarget) hadFocus.current = false;
      }}
    >
      {canDig(phase) && (
        <button
          key="dig"
          type="button"
          className={styles.dig}
          onPointerDown={(e) => {
            if (e.button === 0) store.press();
          }}
          onPointerUp={store.release}
          onPointerLeave={store.release}
          onPointerCancel={store.release}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            store.press();
          }}
          onKeyUp={store.release}
          onBlur={store.release}
          onClick={(e) => {
            // 화면 낭독기처럼 누르고 있을 수 없으면 다음 간판까지 한 번에
            if (e.detail === 0) store.dispatch({ type: "dig", by: Infinity });
          }}
        >
          꾹 눌러 파기
        </button>
      )}
      {phase === "stuck" && step("pull", "간판 뽑기")}
      {phase === "pulled" && step("clean", "흙 털기")}
      {phase === "cleaned" && step("flip", "뒤집어 보기")}
      {phase === "flipped" && step("hang", "벽에 걸기")}
      {phase === "bottom" && (
        <>
          <ShareButton {...share} />
          <Link href={nextPath}>다른 맛집 파기</Link>
          <button key="records" type="button" onClick={showRecords}>
            기록 전부 보기
          </button>
          {step("reset", "처음부터 다시 파기")}
        </>
      )}
    </div>
  );
}

function showRecords() {
  const records = document.querySelector<HTMLDetailsElement>("#records");
  if (!records) return;
  records.open = true;
  records.scrollIntoView();
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

const motionQuery = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return useSyncExternalStore(
    (fn) => {
      const query = matchMedia(motionQuery);
      query.addEventListener("change", fn);
      return () => query.removeEventListener("change", fn);
    },
    () => matchMedia(motionQuery).matches,
    () => false,
  );
}
