import { useSyncExternalStore } from "react";

export function hasWebGL(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

const motionQuery = "(prefers-reduced-motion: reduce)";

export function useReducedMotion() {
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
