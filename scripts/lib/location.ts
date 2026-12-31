import proj4 from "proj4";

// 인허가 좌표계. 보정된 중부원점(EPSG:5174)
const SOURCE =
  "+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 +ellps=bessel +units=m +towgs84=-145.907,505.034,685.756,-1.162,2.347,1.592,6.342 +no_defs";
const SEOUL = { west: 126.7, east: 127.3, south: 37.4, north: 37.75 };

export function toLocation(x: string | null | undefined, y: string | null | undefined): [number, number] | null {
  if (!x?.trim() || !y?.trim()) return null;
  const point: [number, number] = [Number(x), Number(y)];
  if (!point.every(Number.isFinite)) return null;
  const [lng, lat] = proj4(SOURCE, "WGS84", point);
  const inside = lng > SEOUL.west && lng < SEOUL.east && lat > SEOUL.south && lat < SEOUL.north;
  return inside ? [Number(lng.toFixed(6)), Number(lat.toFixed(6))] : null;
}
