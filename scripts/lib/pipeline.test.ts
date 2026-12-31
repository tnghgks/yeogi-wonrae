import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { pickQuote } from "@/lib/genrank/quote";
import type { Results } from "@/lib/genrank/schema";
import type { Permit } from "@/lib/match/permit";
import { shopsSchema } from "@/lib/shops/schema";
import { buildShops, type Override } from "./build";
import { createClient, requestInterval } from "./genrank";
import { mapColumns, readPermits } from "./permits";

const HEADER = "관리번호,인허가일자,영업상태명,폐업일자,소재지전화,지번주소,도로명주소,사업장명,업태구분명,소재지면적,데이터갱신시점";

describe("인허가 CSV", () => {
  const read = async (bytes: Uint8Array | string) => {
    const path = join(await mkdtemp(join(tmpdir(), "permits-")), "a.csv");
    await writeFile(path, bytes);
    return readPermits(path, "서울특별시 성동구");
  };
  it("해당 구만 추출하고 전화번호 제외", async () => {
    const result = await read(
      `\uFEFF${HEADER}\r\n` +
        '1,2020-01-01,영업/정상,,02-123-4567,서울특별시 성동구 성수동2가 1-1,"서울특별시 성동구 연무장길 1, 1층",가,한식,"1,033.5",2026-12-29 00:00:00\r\n' +
        "2,20100101,폐업,20110101,,서울특별시 성동구 성수동2가 1-1,,나,,0,2026-12-28\r\n" +
        "3,2020-01-01,영업/정상,,,서울특별시 중구 명동1가 1,,다,,,2026-12-30\r\n",
    );
    expect(result).toMatchObject({ total: 3, broken: 0, asOf: "2026-12-29" });
    expect(result.records.map((r) => [r.id, r.status, r.closedOn, r.area])).toEqual([
      ["1", "open", null, 1033.5],
      ["2", "closed", "2011-01-01", null],
    ]);
    expect(JSON.stringify(result)).not.toContain("123-4567");
  });
  it("CP949 판별", async () => {
    // "관리번호"의 CP949 바이트. 열이 부족하므로 해석된 이름이 오류에 표시됨
    await expect(read(Uint8Array.from([0xb0, 0xfc, 0xb8, 0xae, 0xb9, 0xf8, 0xc8, 0xa3, 0x0a]))).rejects.toThrow(
      "실제 열: 관리번호",
    );
  });
  it("열 이름이 다르면 중단", () => {
    expect(() => mapColumns(["관리번호", "상호"])).toThrow("CSV 열 없음");
  });
});

describe("GenRank 호출", () => {
  const reply = (status: number, body: unknown, headers = {}) =>
    new Response(JSON.stringify(body), { status, headers });

  it("RATE_LIMITED는 Retry-After만큼 대기 후 재시도", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply(429, { code: "RATE_LIMITED" }, { "retry-after": "7" }))
      .mockResolvedValueOnce(reply(200, { a: 1 }));
    const wait = vi.fn().mockResolvedValue(undefined);
    await expect(createClient("k", { fetch, wait })("/regions")).resolves.toEqual({ a: 1 });
    expect(wait).toHaveBeenCalledWith(7_000);
  });
  it("QUOTA_EXCEEDED는 즉시 중단", async () => {
    const fetch = vi.fn().mockResolvedValue(reply(429, { code: "QUOTA_EXCEEDED" }));
    await expect(createClient("k", { fetch })("/regions")).rejects.toThrow("QUOTA_EXCEEDED");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("한국 시간 일요일은 느리게", () => {
    expect(requestInterval(new Date("2027-01-02T15:30:00Z"))).toBe(6_500);
    expect(requestInterval(new Date("2027-01-03T15:30:00Z"))).toBe(2_200);
  });
});

it("인용문은 원문 그대로의 문장만", () => {
  const text = "- 성수에서는 난포가 유명합니다. 웨이팅이 길어요.\n1. **미도**는 비쌉니다.";
  expect(pickQuote(text, "난포")).toBe("성수에서는 난포가 유명합니다.");
  expect(pickQuote(text, "미도")).toBeNull();
  expect(pickQuote(text, "없는집")).toBeNull();
  expect(pickQuote("1. **난포 (성수점)**: 쌈밥이 유명해요. 줄이 길어요.", "난포")).toBe("쌈밥이 유명해요.");
  expect(pickQuote("- **난포:** 쌈밥이 **유명**해요.", "난포")).toBeNull();
});

describe("가게 생성", () => {
  const permit = (id: string, name: string, over: Partial<Permit> = {}): Permit => ({
    id,
    name,
    status: "open",
    openedOn: "2020-01-01",
    closedOn: null,
    jibun: "서울특별시 성동구 성수동2가 1-1",
    road: null,
    kind: null,
    area: null,
    location: null,
    ...over,
  });
  const results: Results = {
    question: { slug: "q", text: "성수 맛집은?" },
    week_start: "2026-12-27",
    models: [
      { model_id: "a", name: "A" },
      { model_id: "b", name: "B" },
      { model_id: "c", name: "C" },
    ],
    responses: [
      { model_id: "a", status: "ok", response_text: "난포가 좋아요.", entities: [{ name: "난포" }, { name: "캐치테이블" }] },
      { model_id: "b", status: "ok", response_text: "", entities: [{ name: "난포 (성수점)" }, { name: "미도" }] },
      { model_id: "c", status: "failed", response_text: null, entities: [{ name: "난포" }] },
    ],
  };
  const build = (overrides: Override[] = [], previous: Parameters<typeof buildShops>[0]["previous"] = []) =>
    buildShops({
      results: [results],
      permits: {
        region: "seoul-seongdong",
        asOf: "2026-12-29",
        records: [permit("1", "난포"), permit("2", "미도식당", { jibun: "서울특별시 성동구 성수동2가 2" })],
      },
      overrides,
      previous,
    });

  it("표기를 합치고 검토 대상은 공개하지 않음", () => {
    const { shops, decisions, excluded } = build();
    expect(shopsSchema.parse(shops)).toHaveLength(1);
    expect(shops[0]!.picks[0]).toMatchObject({
      models: ["A", "B"],
      quote: { model: "A", text: "난포가 좋아요." },
    });
    expect(decisions.map((d) => d.status)).toEqual(["confirmed", "review"]);
    expect(excluded).toEqual(["캐치테이블"]);
  });
  it("직접 확인한 가게는 공개, 기존 주소 유지", () => {
    const override = { name: "미도", permitId: "2", evidence: "시험", checkedOn: "2026-12-31" };
    const first = build([override]).shops;
    expect(first.map((s) => s.slug)).toEqual(["난포", "미도"]);
    const renamed = first.map((s) => ({ ...s, slug: `${s.slug}-old` }));
    expect(build([override], renamed).shops.map((s) => s.slug)).toEqual(["난포-old", "미도-old"]);
  });
  it("없는 관리번호는 오류", () => {
    expect(() => build([{ name: "미도", permitId: "9", evidence: "시험", checkedOn: "2026-12-31" }])).toThrow(
      "overrides 확인 필요",
    );
  });
});
