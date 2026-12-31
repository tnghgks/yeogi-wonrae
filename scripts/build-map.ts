import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import { feature, merge } from "topojson-client";
import { topology } from "topojson-server";
import { filter, filterWeight, presimplify, simplify } from "topojson-simplify";
import type * as Topo from "topojson-specification";
import { type Point, project } from "@/lib/map/project";
import { type Shape, seoulSchema, UNITS_PER_KM } from "@/lib/map/schema";
import { run, save } from "./lib/cli";

const VERSION = "20261001";
const URL = `https://raw.githubusercontent.com/vuski/admdongkor/master/ver${VERSION}/HangJeongDong_ver${VERSION}.geojson`;
const CACHE = `.cache/map/dong-${VERSION}.geojson`;
// 이보다 작은 굴곡과 섬은 제거. 단위 km²
const DETAIL = 0.002;

type Properties = { adm_nm: string; adm_cd2: string; sgg: string; sidonm: string; sggnm: string };
type Dongs = FeatureCollection<Polygon | MultiPolygon, Properties>;

async function load(): Promise<Dongs> {
  const cached = await readFile(CACHE, "utf8").catch(() => null);
  if (cached) return JSON.parse(cached);
  const res = await fetch(URL, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`경계 데이터 받기 실패: HTTP ${res.status}`);
  const text = await res.text();
  await mkdir(".cache/map", { recursive: true });
  await writeFile(CACHE, text);
  return JSON.parse(text);
}

const polygons = (g: Polygon | MultiPolygon) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);

function toShape(g: Polygon | MultiPolygon): Shape {
  const ring = (points: Position[]) =>
    points.slice(0, -1).flatMap(([x, y]) => [Math.round(x! * UNITS_PER_KM), Math.round(y! * UNITS_PER_KM)]);
  return polygons(g)
    .map((rings) => rings.map(ring).filter((r) => r.length >= 6))
    .filter((rings) => rings.length > 0);
}

run(async () => {
  const all = await load();
  const seoul = all.features
    .filter((f) => f.properties.sidonm === "서울특별시")
    .map((f) => ({
      ...f,
      geometry: {
        type: "MultiPolygon" as const,
        coordinates: polygons(f.geometry).map((rings) => rings.map((r) => r.map((p) => project(p as Point)))),
      },
    }));

  // 이웃한 동이 같은 선을 공유한 채로 단순화
  type Dong = (Topo.Polygon | Topo.MultiPolygon) & { properties: Properties };
  type Seoul = Topo.Topology<{ dongs: { type: "GeometryCollection"; geometries: Dong[] } }>;
  const dongs: Dongs = { type: "FeatureCollection", features: seoul };
  const topo = topology({ dongs }, 1e6) as unknown as Seoul;
  const weighted = presimplify(topo);
  const clean = simplify(filter(weighted, filterWeight(weighted, DETAIL)), DETAIL) as Seoul;

  const geometries = clean.objects.dongs.geometries;
  const byDistrict = Map.groupBy(geometries, (g) => g.properties.sgg);
  const districts = [...byDistrict].map(([code, dongs]) => ({
    code,
    name: dongs[0]!.properties.sggnm,
    shape: toShape(merge(clean, dongs)),
    dongs: dongs.map((g) => ({
      code: g.properties.adm_cd2,
      name: g.properties.adm_nm.split(" ").at(-1)!,
      shape: toShape((feature(clean, g) as Dongs["features"][number]).geometry),
    })),
  }));

  const data = seoulSchema.parse({
    source: "통계청 SGIS 행정동 경계(공공누리 제1유형), 가공 vuski/admdongkor, CC BY 4.0",
    asOf: `${VERSION.slice(0, 4)}-${VERSION.slice(4, 6)}-${VERSION.slice(6)}`,
    districts: districts.sort((a, b) => a.code.localeCompare(b.code)),
  });
  const json = JSON.stringify(data);
  await save("data/map/seoul.json", `${json}\n`);
  const count = data.districts.reduce((n, d) => n + d.dongs.length, 0);
  console.log(`구 ${data.districts.length}개, 동 ${count}개, ${Math.round(json.length / 1024)}KB 저장`);
});
