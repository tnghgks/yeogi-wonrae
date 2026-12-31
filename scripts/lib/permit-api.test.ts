import { expect, it, vi } from "vitest";
import { fetchPermits, SERVICES } from "./permit-api";

const region = { district: "서울특별시 성동구", permitCode: "3030000" };
const item = (id: number, over = {}) => ({
  MNG_NO: `t-${id}`,
  LCPMT_YMD: "20200101",
  SALS_STTS_NM: "폐업",
  CLSBIZ_YMD: "20210101",
  LOTNO_ADDR: "서울특별시 성동구 성수동2가 1-1",
  ROAD_NM_ADDR: "",
  BPLC_NM: `가게${id}`,
  BZSTAT_SE_NM: "한식",
  LCTN_AREA: "30.5",
  TELNO: "02-123-4567",
  DAT_UPDT_PNT: "20261229000000",
  ...over,
});
const page = (totalCount: number, items: unknown, resultCode = "0") =>
  new Response(
    JSON.stringify({ response: { header: { resultCode, resultMsg: "m" }, body: { totalCount, items } } }),
  );
const wait = async () => {};

it("모든 쪽을 받고 전화번호 제외", async () => {
  const first = Array.from({ length: 100 }, (_, i) => item(i));
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError("reset"))
    .mockResolvedValueOnce(page(101, { item: first }))
    .mockResolvedValueOnce(page(101, { item: item(100, { SALS_STTS_NM: "영업/정상", CLSBIZ_YMD: "" }) }));
  const result = await fetchPermits(SERVICES[0], region, "a%2Bb", { fetch, wait });
  expect(result.records).toHaveLength(101);
  expect(result.asOf).toBe("2026-12-29");
  expect(result.records[0]).toMatchObject({ status: "closed", closedOn: "2021-01-01", road: null, area: 30.5 });
  expect(result.records[100]).toMatchObject({ status: "open", closedOn: null });
  expect(JSON.stringify(result)).not.toContain("123-4567");
  expect(new URL(fetch.mock.calls[0]![0]).searchParams.get("serviceKey")).toBe("a+b");
});

it("오류 메시지에 키를 남기지 않음", async () => {
  const fetch = vi.fn().mockImplementation(async () => new Response("bad SECRET", { status: 401 }));
  const error = await fetchPermits(SERVICES[0], region, "SECRET", { fetch, wait }).catch((e) => e);
  expect(error.message).toContain("HTTP 401");
  expect(error.message).not.toContain("SECRET");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("일부만 오거나 다른 구가 오면 중단", async () => {
  const short = vi.fn().mockResolvedValueOnce(page(5, { item: [item(1)] })).mockResolvedValueOnce(page(5, ""));
  await expect(fetchPermits(SERVICES[0], region, "k", { fetch: short, wait })).rejects.toThrow("일부 누락");
  const other = vi.fn().mockResolvedValue(page(1, { item: [item(1, { LOTNO_ADDR: "서울특별시 중구 명동1가 1" })] }));
  await expect(fetchPermits(SERVICES[0], region, "k", { fetch: other, wait })).rejects.toThrow("자치단체코드");
});
