import { expect, it } from "vitest";
import { duration } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";
import { layoutStrata } from "./layout";

const find = (openedOn: string, closedOn: string): Find => ({
  permitId: openedOn,
  name: openedOn,
  openedOn,
  closedOn,
  kind: null,
  area: null,
  floor: null,
  relation: "before",
});
const layout = (finds: Find[], hiddenFindCount = 0) =>
  layoutStrata({ openedOn: "2023-10-27", finds, hiddenFindCount }, "2026-12-31").map((l) => [
    l.type,
    l.emptyYears,
  ]);

it("빈 기간 계산", () => {
  expect(layout([])).toEqual([["opened", 0]]);
  expect(layout([find("1979-03-07", "2007-09-07")])).toEqual([
    ["opened", 0],
    ["find", 16],
  ]);
  expect(layout([find("1979-03-07", "2007-09-07")], 2)[1]).toEqual(["find", 0]);
});

it("겹치는 이웃은 폐업일 순, 빈 기간 없음", () => {
  expect(layout([find("1990-01-01", "2000-01-01"), find("1995-01-01", "2025-01-01")])).toEqual([
    ["find", 0],
    ["opened", 0],
    ["find", 0],
  ]);
});

it("영업 기간", () => {
  expect(duration("1979-03-07", "2007-09-07")).toBe("28년 6개월");
  expect(duration("2016-04-04", "2016-04-25")).toBe("한 달 미만");
  expect(duration("2000-01-31", "2001-01-31")).toBe("1년");
});
