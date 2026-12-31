import type { DigPlan } from "./layout";
import { canDig, type DigAction, type DigState, foundIn, fromSaved, initialState, reduce, toSaved } from "./machine";

export type DigStore = ReturnType<typeof createDigStore>;

export function createDigStore(plan: DigPlan, storageKey: string) {
  const ids = plan.stops.map((s) => s.find.permitId);
  const listeners = new Set<() => void>();
  let state: DigState = initialState;
  let holding = false;
  let frame = 0;
  let last = 0;

  const emit = () => listeners.forEach((fn) => fn());

  function set(next: DigState) {
    if (next === state) return;
    const changed = next.phase !== state.phase;
    state = next;
    if (changed && (next.phase === "clean" || next.phase === "bottom" || next.phase === "street")) {
      try {
        const found = foundIn(localStorage.getItem(storageKey));
        localStorage.setItem(storageKey, JSON.stringify(toSaved(next, ids, found)));
      } catch {
        // 저장이 막혀도 파기는 계속
      }
    }
    emit();
  }

  const dispatch = (action: DigAction) => set(reduce(state, action, plan));

  function tick(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    dispatch({ type: "dig", by: dt * plan.speed });
    if (holding && canDig(state.phase)) frame = requestAnimationFrame(tick);
    else release();
  }

  function press() {
    if (holding || !canDig(state.phase)) return;
    holding = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
    emit();
  }

  function release() {
    cancelAnimationFrame(frame);
    if (!holding) return;
    holding = false;
    emit();
  }

  return {
    get: () => state,
    isHolding: () => holding,
    dispatch,
    press,
    release,
    restore() {
      try {
        set(fromSaved(localStorage.getItem(storageKey), ids, plan));
      } catch {
        // 저장소를 읽을 수 없으면 처음부터 시작
      }
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
