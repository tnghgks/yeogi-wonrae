const JIBUN =
  /[구군시]\s+(\S+(?:동|가|리|로))\s+(산\s*)?0*(\d+)(?:번지\s+0*(\d+)호|\s*-\s*0*(\d+))?(?![\d층호])/;
const ROAD = /[구군시]\s+(\S+(?:로|길))\s+(지하\s*)?0*(\d+)(?:\s*-\s*0*(\d+))?(?![\d층호])/;

const lot = (main: string, sub?: string) => (sub && Number(sub) > 0 ? `${main}-${sub}` : main);

export function addressKey(jibun: string | null, road: string | null): string | null {
  const j = jibun && JIBUN.exec(jibun.normalize("NFKC"));
  if (j) return `${j[1]} ${j[2] ? "산" : ""}${lot(j[3]!, j[4] ?? j[5])}`;
  const r = road && ROAD.exec(road.normalize("NFKC"));
  if (r) return `${r[1]} ${r[2] ? "지하" : ""}${lot(r[3]!, r[4])}`;
  return null;
}

export function parseFloor(...addresses: (string | null)[]): string | null {
  for (const address of addresses) {
    const m = address
      ?.normalize("NFKC")
      .match(/(지하|지|B)\s*(\d+)\s*층?(?=$|[\s,()호])|(\d+(?:[,~]\d+)*)\s*층/i);
    if (!m) continue;
    if (m[2]) {
      // 도로명의 "지하 123"은 층이 아닌 건물번호
      if (!/층/.test(m[0]) && Number(m[2]) > 9) continue;
      return `지하 ${m[2]}층`;
    }
    return `${m[3]}층`;
  }
  return null;
}
