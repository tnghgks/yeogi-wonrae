export type Phase = "street" | "digging" | "found" | "clean" | "bottom";

export type DigState = {
  phase: Phase;
  depth: number;
  // 닦아서 벽에 건 간판 수. clean 단계에서는 방금 닦은 간판 포함
  hung: number;
};

export type DigAction = { type: "dig"; by: number } | { type: "clean" } | { type: "reset" };

export type DigTargets = { stops: readonly { depth: number }[]; bottom: number };

export const initialState: DigState = { phase: "street", depth: 0, hung: 0 };

export const canDig = (phase: Phase) => phase === "street" || phase === "digging" || phase === "clean";

// 지금 다루는 간판의 순번
export const activeIndex = ({ phase, hung }: DigState) => (phase === "clean" ? hung - 1 : hung);

export function reduce(state: DigState, action: DigAction, plan: DigTargets): DigState {
  switch (action.type) {
    case "dig": {
      if (!canDig(state.phase) || action.by <= 0) return state;
      const stop = plan.stops[state.hung];
      const target = stop?.depth ?? plan.bottom;
      const depth = state.depth + action.by;
      if (depth < target) return { ...state, phase: "digging", depth };
      return { ...state, phase: stop ? "found" : "bottom", depth: target };
    }
    case "clean":
      return state.phase === "found" ? { ...state, phase: "clean", hung: state.hung + 1 } : state;
    case "reset":
      return initialState;
  }
}

// found는 처음부터 다시 파도 남는 박물관 기록
export type Saved = { hung: string[]; done: boolean; found: string[] };

export const digKey = (shop: { region: string; slug: string }) => `yeogi:dig:${shop.region}/${shop.slug}`;

export function toSaved(state: DigState, ids: readonly string[], found: readonly string[] = []): Saved {
  const hung = ids.slice(0, state.hung);
  return { hung, done: state.phase === "bottom", found: [...new Set([...found, ...hung])] };
}

export function foundIn(raw: string | null): string[] {
  const saved = parse(raw);
  const list = [saved?.found, saved?.hung].flatMap((v) => (Array.isArray(v) ? v : []));
  return [...new Set(list.filter((id) => typeof id === "string"))];
}

function parse(raw: string | null): Partial<Saved> | null {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

// 저장 뒤 데이터가 바뀌면 순서가 같은 간판까지만 복원
export function fromSaved(raw: string | null, ids: readonly string[], plan: DigTargets): DigState {
  const saved = parse(raw);
  if (!saved || !Array.isArray(saved.hung)) return initialState;
  const list = saved.hung;
  let hung = 0;
  while (hung < ids.length && list[hung] === ids[hung]) hung++;
  if (saved.done === true && hung === ids.length) return { phase: "bottom", depth: plan.bottom, hung };
  return hung === 0 ? initialState : { phase: "clean", depth: plan.stops[hung - 1]!.depth, hung };
}
