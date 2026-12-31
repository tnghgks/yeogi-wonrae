import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { parseDate } from "@/lib/match/date";
import type { Permit } from "@/lib/match/permit";
import { inDistrict, toPermit } from "./permits";

const BASE = "https://apis.data.go.kr/1741000";
const PAGE_SIZE = 100;
const MAX_TRIES = 4;

export const SERVICES = [
  { path: "general_restaurants_v2", label: "일반음식점" },
  { path: "rest_cafes_v2", label: "휴게음식점" },
] as const;

const value = z.union([z.string(), z.number().transform(String)]).nullish();
const itemSchema = z.object({
  MNG_NO: value,
  LCPMT_YMD: value,
  SALS_STTS_NM: value,
  CLSBIZ_YMD: value,
  LOTNO_ADDR: value,
  ROAD_NM_ADDR: value,
  BPLC_NM: value,
  BZSTAT_SE_NM: value,
  LCTN_AREA: value,
  CRD_INFO_X: value,
  CRD_INFO_Y: value,
  DAT_UPDT_PNT: value,
});
const pageSchema = z.object({
  response: z.object({
    header: z.object({ resultCode: z.coerce.string(), resultMsg: z.string().nullish() }),
    body: z
      .object({
        totalCount: z.coerce.number().int(),
        items: z
          .union([
            z.object({ item: z.union([z.array(itemSchema), itemSchema.transform((i) => [i])]) }),
            z.literal("").transform(() => ({ item: [] })),
          ])
          .nullish(),
      })
      .nullish(),
  }),
});

type Options = { fetch?: typeof fetch; wait?: (ms: number) => Promise<unknown> };

export async function fetchPermits(
  service: (typeof SERVICES)[number],
  region: { district: string; permitCode: string },
  key: string,
  options: Options = {},
) {
  const request = options.fetch ?? fetch;
  const wait = options.wait ?? sleep;
  // 포털은 인코딩된 키와 원래 키를 모두 제공
  const serviceKey = key.includes("%") ? decodeURIComponent(key) : key;

  async function getPage(pageNo: number) {
    const query = new URLSearchParams({
      serviceKey,
      pageNo: String(pageNo),
      numOfRows: String(PAGE_SIZE),
      returnType: "json",
      "cond[OPN_ATMY_GRP_CD::EQ]": region.permitCode,
    });
    for (let attempt = 1; ; attempt++) {
      let failure: string;
      let retryable = true;
      try {
        const res = await request(`${BASE}/${service.path}/info_v2?${query}`, {
          signal: AbortSignal.timeout(30_000),
        });
        const body = await res.text();
        const parsed = pageSchema.safeParse(parseJson(body));
        if (res.ok && parsed.success) {
          const { header, body: page } = parsed.data.response;
          if (page && Number(header.resultCode) === 0) {
            return { total: page.totalCount, items: page.items?.item ?? [] };
          }
          failure = `${header.resultCode} ${header.resultMsg ?? ""}`;
          retryable = false;
        } else {
          const snippet = body.slice(0, 200).replaceAll(serviceKey, "***").replaceAll(key, "***");
          failure = `HTTP ${res.status} ${snippet}`;
          retryable = res.status >= 500;
        }
      } catch (error) {
        failure = error instanceof Error ? error.name : "연결 실패";
      }
      if (!retryable || attempt === MAX_TRIES) throw new Error(`${service.label} API 오류: ${failure}`);
      await wait(2_000 * attempt);
    }
  }

  const byId = new Map<string, Permit>();
  let total = 0;
  let received = 0;
  let outside = 0;
  let broken = 0;
  let asOf: string | null = null;

  for (let page = 1; page === 1 || received < total; page++) {
    const { total: count, items } = await getPage(page);
    total = count;
    if (items.length === 0) break;
    received += items.length;
    for (const item of items) {
      const raw = {
        id: item.MNG_NO,
        openedOn: item.LCPMT_YMD,
        status: item.SALS_STTS_NM,
        closedOn: item.CLSBIZ_YMD,
        jibun: item.LOTNO_ADDR,
        road: item.ROAD_NM_ADDR,
        name: item.BPLC_NM,
        kind: item.BZSTAT_SE_NM,
        area: item.LCTN_AREA,
        x: item.CRD_INFO_X,
        y: item.CRD_INFO_Y,
      };
      if (!inDistrict(raw, region.district)) {
        outside++;
        continue;
      }
      const day = parseDate(item.DAT_UPDT_PNT?.slice(0, 8)) ?? parseDate(item.DAT_UPDT_PNT);
      if (day && (!asOf || day > asOf)) asOf = day;
      const permit = toPermit(raw);
      if (permit) byId.set(permit.id, permit);
      else broken++;
    }
  }

  if (received === 0 || received < total) throw new Error(`${service.label} 일부 누락: ${received}/${total}`);
  if (byId.size < received / 2) {
    throw new Error(`${service.label} 자치단체코드 확인 필요: ${region.district} ${byId.size}/${received}`);
  }
  return { records: [...byId.values()], total, outside, broken, asOf };
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}
