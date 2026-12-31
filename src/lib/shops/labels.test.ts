import { expect, it } from "vitest";
import { duration, weekLabel } from "./labels";

it("영업 기간", () => {
  expect(duration("1979-03-07", "2007-09-07")).toBe("28년 6개월");
  expect(duration("2016-04-04", "2016-04-25")).toBe("한 달 미만");
  expect(duration("2000-01-31", "2001-01-31")).toBe("1년");
});

it("측정 주", () => {
  expect(weekLabel("2026-12-27")).toBe("12월 27일 주");
  expect(weekLabel("2027-01-03")).toBe("1월 3일 주");
});
