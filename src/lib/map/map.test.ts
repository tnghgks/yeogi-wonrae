import { describe, expect, it } from "vitest";
import seoulJson from "../../../data/map/seoul.json";
import { getRegion, publishedRegions } from "../shops/data";
import { contains, spread } from "./geometry";
import { mapAreas, mapPins } from "./pins";
import { type Point, project } from "./project";
import { seoulSchema, UNITS_PER_KM } from "./schema";

const seoul = seoulSchema.parse(seoulJson);
const nameAt = (place: Point) => {
  const [x, y] = project(place);
  const at: Point = [x * UNITS_PER_KM, y * UNITS_PER_KM];
  return seoul.districts.find((d) => contains(d.shape, at))?.name;
};

describe("서울 경계", () => {
  it("구 25개와 동 427개, 이름 중복 없음", () => {
    expect(new Set(seoul.districts.map((d) => d.name)).size).toBe(25);
    const dongs = seoul.districts.flatMap((d) => d.dongs.map((n) => n.code));
    expect(new Set(dongs).size).toBe(427);
  });
  it("알려진 장소가 맞는 구에 있음", () => {
    expect(nameAt([126.978, 37.5665])).toBe("중구");
    expect(nameAt([127.0276, 37.4979])).toMatch(/강남구|서초구/);
    expect(nameAt([127.1, 37.2])).toBeUndefined();
  });
});

describe("가게 핀", () => {
  const pins = mapPins();
  it("위치가 있는 모든 가게가 지도에 있음", () => {
    const shops = publishedRegions.flatMap((r) => getRegion(r)!.shops);
    expect(pins).toHaveLength(shops.filter((s) => s.location).length);
    expect(pins.length).toBeGreaterThan(shops.length * 0.9);
  });
  it("데이터가 있는 구만 가게 수를 표시", () => {
    expect(mapAreas(pins).map((a) => [a.name, a.count])).toEqual([["성동구", pins.length]]);
  });
  it("겹친 핀은 떨어뜨리고 멀리 있는 핀은 그대로", () => {
    const [a, b, far] = spread([[0, 0], [0, 0], [100, 0]], 5) as [Point, Point, Point];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(4.9);
    expect(far[0]).toBeCloseTo(100, 0);
  });
});
