import { describe, expect, it } from "vitest";
import { addressKey, parseFloor } from "./address";
import { checkBaseline } from "./baseline";
import { findCurrent } from "./current";
import { parseDate } from "./date";
import { findFormer } from "./finds";
import { cleanName } from "./name";
import type { Permit } from "./permit";

let seq = 0;
const permit = (over: Partial<Permit>): Permit => ({
  id: `test-${String(++seq).padStart(4, "0")}`,
  name: "가게",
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
const closed = (name: string, openedOn: string | null, closedOn: string | null, over: Partial<Permit> = {}) =>
  permit({ name, status: "closed", openedOn, closedOn, ...over });

describe("상호 정리", () => {
  it.each([
    ["능동미나리 성수점", "능동미나리", "성수"],
    ["능동미나리 (성수점)", "능동미나리", "성수"],
    ["능동미나리성수점", "능동미나리", "성수"],
    ["능동미나리 성수", "능동미나리", "성수"],
    ["주식회사 능동미나리 성수지점", "능동미나리", "성수"],
    ["주식회사 난포 성수 본점", "난포", "성수"],
    ["오우드 성수2호점", "오우드", "성수2호점"],
    ["난포 본점", "난포", "본점"],
    ["㈜난포", "난포", null],
    ["르프리크(LE FREAK)", "르프리크", null],
    ["목금(木金)", "목금", null],
    ["(LE FREAK)", "lefreak", null],
    ["소문난성수감자탕", "소문난성수감자탕", null],
    ["성수 반점", "성수반점", null],
    ["커피 전문점", "커피전문점", null],
    ["성수점", "성수점", null],
    ["Mia's Kitchen", "miaskitchen", null],
    ["!!", "", null],
  ])("%s", (raw, base, branch) => {
    expect(cleanName(raw)).toMatchObject({ base, branch });
  });
});

describe("주소", () => {
  it.each([
    ["서울특별시 성동구 성수동2가 310-14 1층", "성수동2가 310-14"],
    ["서울특별시 성동구 성수동2가 310번지 14호", "성수동2가 310-14"],
    ["서울특별시 성동구 성수동2가 0310-0014", "성수동2가 310-14"],
    ["서울특별시 성동구 성수동2가 310 2층", "성수동2가 310"],
    ["서울특별시 성동구 성수동2가 310번지 2층", "성수동2가 310"],
    ["서울특별시 중구 을지로3가 95-5", "을지로3가 95-5"],
    ["서울특별시 성동구 옥수동 산 12-3", "옥수동 산12-3"],
  ])("%s", (raw, key) => expect(addressKey(raw, null)).toBe(key));

  it("지번이 없으면 도로명 사용", () => {
    expect(addressKey(null, "서울특별시 성동구 연무장길 7-1, 1층 (성수동2가)")).toBe("연무장길 7-1");
    expect(addressKey(null, null)).toBeNull();
  });

  it("층", () => {
    expect(parseFloor("서울특별시 성동구 연무장길 7, 지하1층 (성수동2가)")).toBe("지하 1층");
    expect(parseFloor("서울특별시 성동구 연무장길 7, 1,2층 (성수동2가)")).toBe("1,2층");
    expect(parseFloor("서울특별시 성동구 아차산로 지하 100")).toBeNull();
    expect(parseFloor(null, "서울특별시 성동구 성수동2가 310-14")).toBeNull();
  });
});

it("날짜", () => {
  expect(parseDate("20231027")).toBe("2023-10-27");
  expect(parseDate("2023-10-27 00:00:00")).toBe("2023-10-27");
  expect(parseDate("2023-02-30")).toBeNull();
  expect(parseDate("")).toBeNull();
});

describe("현재 가게 찾기", () => {
  it("영업 중인 기록 하나면 확인", () => {
    const open = permit({ name: "난포" });
    expect(findCurrent("난포 성수점", [open, closed("난포", "2000-01-01", "2001-01-01")])).toEqual({
      status: "confirmed",
      permit: open,
    });
  });
  it("주소가 둘이면 검토", () => {
    const list = [permit({ name: "난포" }), permit({ name: "난포", jibun: "서울특별시 성동구 성수동1가 2" })];
    expect(findCurrent("난포", list).status).toBe("review");
  });
  it("지점명이 다르면 검토", () => {
    expect(findCurrent("난포 성수점", [permit({ name: "난포 왕십리점" })]).status).toBe("review");
  });
  it("주소가 둘이어도 지점명이 같은 곳이 하나면 확인", () => {
    const seongsu = permit({ name: "난포 성수점" });
    const other = permit({ name: "난포 왕십리점", jibun: "서울특별시 성동구 행당동 2" });
    expect(findCurrent("난포 성수", [other, seongsu])).toEqual({ status: "confirmed", permit: seongsu });
  });
  it("다른 호점이나 비슷한 상호가 있으면 검토", () => {
    expect(findCurrent("난포", [permit({ name: "난포 성수2호점" })]).status).toBe("review");
    const near = permit({ name: "난포커피", jibun: "서울특별시 성동구 성수동2가 9" });
    expect(findCurrent("난포", [permit({ name: "난포 서울숲" }), near]).status).toBe("review");
    expect(findCurrent("난포", [permit({ name: "난포" }), near]).status).toBe("confirmed");
  });
  it("띄어쓰기만 다르면 확인", () => {
    expect(findCurrent("난포성수", [permit({ name: "난포 성수" })]).status).toBe("confirmed");
  });
  it("일부만 같으면 검토, 한 글자는 무시", () => {
    expect(findCurrent("난포", [permit({ name: "난포식당" })]).status).toBe("review");
    expect(findCurrent("난포", [permit({ name: "포" })]).status).toBe("none");
  });
  it("영업 중 기록이 없으면 제외", () => {
    expect(findCurrent("난포", [closed("난포", "2000-01-01", "2001-01-01")]).status).toBe("none");
  });
});

describe("옛 가게", () => {
  const current = permit({ name: "난포 성수점", openedOn: "2010-05-05" });
  const relations = (...list: Permit[]) =>
    findFormer(current, list).finds.map((f) => [f.name, f.relation]);

  it("같은 날 폐업과 개업은 before, 하루라도 겹치면 neighbor", () => {
    expect(
      relations(closed("가", "2000-01-01", "2010-05-05"), closed("나", "2000-01-01", "2010-05-06")),
    ).toEqual([
      ["가", "before"],
      ["나", "neighbor"],
    ]);
  });
  it("재허가, 날짜 누락, 뒤집힌 날짜, 다른 주소 제외", () => {
    expect(
      relations(
        closed("난포", "2000-01-01", "2009-01-01"),
        closed("가", null, "2009-01-01"),
        closed("나", "2000-01-01", null),
        closed("다", "2009-01-01", "2000-01-01"),
        closed("라", "2000-01-01", "2009-01-01", { jibun: "서울특별시 성동구 성수동2가 1-10" }),
      ),
    ).toEqual([]);
  });
  it("before 우선, 긴 순으로 4곳", () => {
    const result = findFormer(current, [
      closed("이웃", "1980-01-01", "2020-01-01"),
      closed("1년", "2000-01-01", "2001-01-01"),
      closed("3년", "2000-01-01", "2003-01-01"),
      closed("2년", "2000-01-01", "2002-01-01"),
      closed("4년", "2000-01-01", "2004-01-01"),
    ]);
    expect(result.finds.map((f) => f.name)).toEqual(["4년", "3년", "2년", "1년"]);
    expect(result.hiddenFindCount).toBe(1);
  });
});

it("기준값 3곳", () => {
  const at = (lot: string) => ({ jibun: `서울특별시 성동구 ${lot}` });
  const permits = [
    permit({ name: "능동미나리 성수점", openedOn: "2023-10-27", ...at("성수동2가 310-14") }),
    closed("솥뚜껑오겹살", "1979-03-07", "2007-09-07", at("성수동2가 310-14")),
    permit({ name: "소문난성수감자탕", openedOn: "1995-07-06", ...at("성수동2가 315-100") }),
    closed("사계절식당", "1984-05-26", "2013-04-01", at("성수동2가 315-100")),
    closed("이지더즈잇", "2021-08-20", "2024-01-31", at("성수동2가 315-100")),
    permit({ name: "할머니의 레시피", openedOn: "2018-01-25", ...at("성수동1가 668-108") }),
  ];
  expect(checkBaseline(permits).filter((b) => !b.ok)).toEqual([]);
  expect(checkBaseline(permits.slice(1)).filter((b) => !b.ok)).toHaveLength(1);
});
