import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import { parse } from "csv-parse";
import { parseDate } from "@/lib/match/date";
import { type Permit, permitSchema } from "@/lib/match/permit";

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
const UPDATED = ["데이터갱신시점", "데이터갱신일자", "최종수정시점"];

type Column = keyof typeof COLUMNS;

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
  return { index, updated: names.findIndex((n) => UPDATED.includes(n)) };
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

const text = (v: string | undefined) => v?.trim() || null;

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
    const { index, updated } = columns;
    const jibun = text(row[index.jibun]);
    const road = text(row[index.road]);
    if (![jibun, road].some((a) => a?.startsWith(`${district} `))) continue;
    if (row.length !== width) {
      broken++;
      continue;
    }
    const day = updated >= 0 ? parseDate(row[updated]) : null;
    if (day && (!asOf || day > asOf)) asOf = day;

    const status = text(row[index.status]) ?? "";
    const area = Number(row[index.area]?.replaceAll(",", ""));
    const parsed = permitSchema.safeParse({
      id: text(row[index.id]),
      name: text(row[index.name]),
      status: /^영업/.test(status) ? "open" : /폐업/.test(status) ? "closed" : "other",
      openedOn: parseDate(row[index.openedOn]),
      closedOn: parseDate(row[index.closedOn]),
      jibun,
      road,
      kind: text(row[index.kind]),
      area: area > 0 ? area : null,
    });
    if (parsed.success) records.push(parsed.data);
    else broken++;
  }
  if (!columns) throw new Error(`빈 CSV: ${path}`);
  return { records, total, broken, asOf, encoding };
}
