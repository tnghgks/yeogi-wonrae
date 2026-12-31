import seoulJson from "../../../data/map/seoul.json";
import { getRegion, pickedBy, publishedRegions, shopPath } from "../shops/data";
import { contains, spread } from "./geometry";
import { type Point, project } from "./project";
import { seoulSchema, UNITS_PER_KM } from "./schema";

// 핀끼리 떨어질 최소 거리. 단위 10m
const PIN_GAP = 5;

export type MapPin = {
  path: string;
  name: string;
  pickCount: number;
  district: string;
  dong: string;
  at: Point;
};

export type MapArea = { code: string; name: string; count: number };

const seoul = seoulSchema.parse(seoulJson);

// 위치가 확인된 가게만. 동 경계 안에 있지 않으면 지도에서 제외
export function mapPins(): MapPin[] {
  const pins = publishedRegions.flatMap((region) =>
    getRegion(region)!.shops.flatMap((shop) => {
      if (!shop.location) return [];
      const [x, y] = project(shop.location);
      const at: Point = [x * UNITS_PER_KM, y * UNITS_PER_KM];
      const district = seoul.districts.find((d) => contains(d.shape, at));
      const dong = district?.dongs.find((d) => contains(d.shape, at));
      if (!district || !dong) return [];
      return [
        { path: shopPath(shop), name: shop.name, pickCount: pickedBy(shop).length, district: district.code, dong: dong.code, at },
      ];
    }),
  );
  const places = spread(pins.map((p) => p.at), PIN_GAP);
  return pins.map((pin, i) => ({ ...pin, at: places[i]!.map((v) => Math.round(v * 10) / 10) as Point }));
}

// 가게가 많은 구부터
export function mapAreas(pins: MapPin[]): MapArea[] {
  return seoul.districts
    .map(({ code, name }) => ({ code, name, count: pins.filter((p) => p.district === code).length }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);
}
