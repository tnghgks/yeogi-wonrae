import type { DigPlan } from "./layout";
import { canDig, type DigAction, type DigState, foundIn, fromSaved, initialState, reduce, toSaved } from "./machine";

export type DigStore = ReturnType<typeof createDigStore>;

export function createDigStore(plan: DigPlan, storageKey: string) {
  const ids = plan.stops.map((s) => s.find.permitId);
  // 나올 간판이 없으면 한 번 눌러 끝까지
  const auto = ids.length === 0;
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
    // 자동으로 팔 때는 느린 기기에서도 걸리는 시간을 지킴
    const dt = Math.min(auto ? 0.4 : 0.1, (now - last) / 1000);
    last = now;
    // 자동으로 팔 때는 천천히 시작하고 천천히 멈춤
    const pace = auto ? 1.35 - 0.7 * Math.abs((2 * state.depth) / plan.bottom - 1) : 1;
    dispatch({ type: "dig", by: dt * plan.speed * pace });
    if (holding && canDig(state.phase)) frame = requestAnimationFrame(tick);
    else stop();
  }

  function press() {
    if (holding || !canDig(state.phase)) return;
    holding = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
    emit();
  }

  function release() {
    if (!auto) stop();
  }

  function stop() {
    cancelAnimationFrame(frame);
    if (!holding) return;
    holding = false;
    emit();
  }

  return {
    get: () => state,
    isHolding: () => holding,
    dispatch,
    auto,
    press,
    release,
    stop,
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
