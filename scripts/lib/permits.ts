import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import { parse } from "csv-parse";
import { parseDate } from "@/lib/match/date";
import { type Permit, permitSchema } from "@/lib/match/permit";
import { toLocation } from "./location";

// 원본에서 확인된 열 이름만 허용
const COLUMNS = {
  id: ["관리번호"],
  openedOn: ["인허가일자"],
  status: ["영업상태명", "영업상태"],
  closedOn: ["폐업일자"],
  jibun: ["지번주소", "소재지전체주소"],
  road: ["도로명주소", "도로명전체주소"],
  name: ["사업장명"],
  kind: ["업태구분명"],
  area: ["소재지면적"],
} as const;
const OPTIONAL = {
  x: ["좌표정보(X)", "좌표정보X(EPSG5174)", "좌표정보(x)"],
  y: ["좌표정보(Y)", "좌표정보Y(EPSG5174)", "좌표정보(y)"],
} as const;
const UPDATED = ["데이터갱신시점", "데이터갱신일자", "최종수정시점"];

type Column = keyof typeof COLUMNS;
type Extra = keyof typeof OPTIONAL;
export type RawPermit = Record<Column, string | null | undefined> & Partial<Record<Extra, string | null>>;

const text = (v: string | null | undefined) => v?.trim() || null;

export const inDistrict = (raw: RawPermit, district: string) =>
  [raw.jibun, raw.road].some((a) => a?.trim().startsWith(`${district} `));

export function toPermit(raw: RawPermit): Permit | null {
  const status = text(raw.status) ?? "";
  const area = Number(raw.area?.replaceAll(",", ""));
  const open = /^영업/.test(status);
  const parsed = permitSchema.safeParse({
    id: text(raw.id),
    name: text(raw.name),
    status: open ? "open" : /폐업/.test(status) ? "closed" : "other",
    openedOn: parseDate(raw.openedOn),
    closedOn: parseDate(raw.closedOn),
    jibun: text(raw.jibun),
    road: text(raw.road),
    kind: text(raw.kind),
    area: area > 0 ? area : null,
    location: open ? toLocation(raw.x, raw.y) : null,
  });
  return parsed.success ? parsed.data : null;
}

export function mapColumns(header: string[]) {
  const names = header.map((h) => h.trim());
  const index = {} as Record<Column, number>;
  const missing: string[] = [];
  for (const [column, aliases] of Object.entries(COLUMNS) as [Column, readonly string[]][]) {
    index[column] = names.findIndex((n) => aliases.includes(n));
    if (index[column] < 0) missing.push(aliases.join(" 또는 "));
  }
  if (missing.length > 0) {
    throw new Error(`CSV 열 없음: ${missing.join(", ")}\n실제 열: ${names.join(", ")}`);
  }
  const extra = Object.entries(OPTIONAL).map(
    ([column, aliases]) => [column, names.findIndex((n) => (aliases as readonly string[]).includes(n))] as const,
  );
  return { index, extra, updated: names.findIndex((n) => UPDATED.includes(n)) };
}

async function detectEncoding(path: string): Promise<"utf-8" | "euc-kr"> {
  const file = await open(path);
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(65_536), 0, 65_536, 0);
    new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, bytesRead), { stream: true });
    return "utf-8";
  } catch (error) {
    if (error instanceof TypeError) return "euc-kr";
    throw error;
  } finally {
    await file.close();
  }
}

export async function readPermits(path: string, district: string) {
  const encoding = await detectEncoding(path);
  const decoded = Readable.toWeb(createReadStream(path)).pipeThrough(
    new TextDecoderStream(encoding) as never,
  );
  const rows = Readable.fromWeb(decoded as never).pipe(
    parse({ bom: true, relax_quotes: true, relax_column_count: true, skip_empty_lines: true }),
  );

  let columns: ReturnType<typeof mapColumns> | null = null;
  let width = 0;
  let total = 0;
  let broken = 0;
  let asOf: string | null = null;
  const records: Permit[] = [];

  for await (const row of rows as AsyncIterable<string[]>) {
    if (!columns) {
      columns = mapColumns(row);
      width = row.length;
      continue;
    }
    total++;
    const { index, extra, updated } = columns;
    const raw = Object.fromEntries(
      [...Object.entries(index), ...extra].map(([column, i]) => [column, row[i]]),
    ) as RawPermit;
    if (!inDistrict(raw, district)) continue;
    if (row.length !== width) {
      broken++;
      continue;
    }
    const day = updated >= 0 ? parseDate(row[updated]) : null;
    if (day && (!asOf || day > asOf)) asOf = day;

    const permit = toPermit(raw);
    if (permit) records.push(permit);
    else broken++;
  }
  if (!columns) throw new Error(`빈 CSV: ${path}`);
  return { records, total, broken, asOf, encoding };
}
