import { expect, it } from "vitest";
import { toLocation } from "./location";

it("인허가 좌표를 경도, 위도로 변환", () => {
  // 서울시청 부근
  const [lng, lat] = toLocation("197859", "451667")!;
  expect(lng).toBeCloseTo(126.978, 1);
  expect(lat).toBeCloseTo(37.566, 1);
});

it("빈 값과 서울 밖 좌표는 버림", () => {
  expect(toLocation("", "451667")).toBeNull();
  expect(toLocation(null, null)).toBeNull();
  expect(toLocation("0", "0")).toBeNull();
});
