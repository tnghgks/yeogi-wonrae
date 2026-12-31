// 서울 한가운데를 원점으로 하는 평면 좌표. 1은 1km, y는 북쪽
const ORIGIN = { lng: 126.99, lat: 37.56 };
const KM_PER_DEGREE = 111.32;
const SHRINK = Math.cos((ORIGIN.lat * Math.PI) / 180);

export type Point = [number, number];

export const project = ([lng, lat]: Point): Point => [
  (lng - ORIGIN.lng) * KM_PER_DEGREE * SHRINK,
  (lat - ORIGIN.lat) * KM_PER_DEGREE,
];
