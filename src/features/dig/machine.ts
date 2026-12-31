export type Phase =
  | "street"
  | "digging"
  | "stuck"
  | "pulled"
  | "cleaned"
  | "flipped"
  | "hung"
  | "bottom";

export type DigState = {
  phase: Phase;
  depth: number;
  // 벽에 건 간판 수. 지금 다루는 간판의 순번과 같음
  hung: number;
};

export type DigAction =
  | { type: "dig"; by: number }
  | { type: "pull" }
  | { type: "clean" }
  | { type: "flip" }
  | { type: "hang" }
  | { type: "reset" };

export type DigTargets = { stops: readonly { depth: number }[]; bottom: number };

export const initialState: DigState = { phase: "street", depth: 0, hung: 0 };

export const canDig = (phase: Phase) => phase === "street" || phase === "digging" || phase === "hung";

export function reduce(state: DigState, action: DigAction, plan: DigTargets): DigState {
  const move = (from: Phase, to: Phase) => (state.phase === from ? { ...state, phase: to } : state);

  switch (action.type) {
    case "dig": {
      if (!canDig(state.phase) || action.by <= 0) return state;
      const stop = plan.stops[state.hung];
      const target = stop?.depth ?? plan.bottom;
      const depth = state.depth + action.by;
      if (depth < target) return { ...state, phase: "digging", depth };
      return { ...state, phase: stop ? "stuck" : "bottom", depth: target };
    }
    case "pull":
      return move("stuck", "pulled");
    case "clean":
      return move("pulled", "cleaned");
    case "flip":
      return move("cleaned", "flipped");
    case "hang":
      return state.phase === "flipped" ? { ...state, phase: "hung", hung: state.hung + 1 } : state;
    case "reset":
      return initialState;
  }
}

export type Saved = { hung: string[]; done: boolean };

export function toSaved(state: DigState, ids: readonly string[]): Saved {
  return { hung: ids.slice(0, state.hung), done: state.phase === "bottom" };
}

// 저장 뒤 데이터가 바뀌면 순서가 같은 간판까지만 복원
export function fromSaved(raw: string | null, ids: readonly string[], plan: DigTargets): DigState {
  let saved: Partial<Saved> | null;
  try {
    saved = JSON.parse(raw ?? "null");
  } catch {
    return initialState;
  }
  if (!saved || !Array.isArray(saved.hung)) return initialState;
  const list = saved.hung;
  let hung = 0;
  while (hung < ids.length && list[hung] === ids[hung]) hung++;
  if (saved.done === true && hung === ids.length) return { phase: "bottom", depth: plan.bottom, hung };
  return hung === 0 ? initialState : { phase: "hung", depth: plan.stops[hung - 1]!.depth, hung };
}
