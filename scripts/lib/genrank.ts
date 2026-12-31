import { setTimeout as sleep } from "node:timers/promises";

const BASE = "https://www.genrank.com/api/v2";
const MAX_TRIES = 4;

export class GenRankError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`GenRank ${status} ${code}`);
  }
}

// 공모전 키는 분당 30회, 일요일(KST)은 분당 10회
export function requestInterval(now = new Date()): number {
  const kstDay = new Date(now.getTime() + 9 * 3_600_000).getUTCDay();
  return kstDay === 0 ? 6_500 : 2_200;
}

export function createClient(key: string, options: { fetch?: typeof fetch; wait?: (ms: number) => Promise<unknown> } = {}) {
  const request = options.fetch ?? fetch;
  const wait = options.wait ?? sleep;
  let started = false;

  return async function get(path: string, params: Record<string, string> = {}): Promise<unknown> {
    const url = `${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`;
    for (let attempt = 1; ; attempt++) {
      if (started) await wait(requestInterval());
      started = true;
      const res = await request(url, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) return res.json();

      const body = (await res.json().catch(() => null)) as { code?: string } | null;
      const error = new GenRankError(res.status, body?.code ?? "UNKNOWN");
      const retryable = error.code === "RATE_LIMITED" || res.status >= 500;
      if (!retryable || attempt === MAX_TRIES) throw error;
      const retryAfter = Number(res.headers.get("retry-after"));
      await wait((retryAfter > 0 ? retryAfter : 5 * attempt) * 1_000);
    }
  };
}
