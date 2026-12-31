import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { type Permit, permitFileSchema } from "@/lib/match/permit";
import { REGIONS } from "@/lib/regions";
import { readArgs, run, save } from "./lib/cli";
import { readPermits } from "./lib/permits";

const SOURCE = ".cache/permits";

run(async () => {
  const args = readArgs();
  const { region } = args;
  const files =
    args.positionals.length > 0
      ? args.positionals
      : (await readdir(SOURCE).catch(() => []))
          .filter((f) => f.toLowerCase().endsWith(".csv"))
          .map((f) => join(SOURCE, f));
  if (files.length === 0) throw new Error(`${SOURCE}/에 인허가 CSV 필요`);

  const byId = new Map<string, Permit>();
  const dates: string[] = [];
  for (const file of files) {
    const { records, total, broken, asOf, encoding } = await readPermits(file, REGIONS[region].district);
    for (const record of records) byId.set(record.id, record);
    if (asOf) dates.push(asOf);
    console.log(`${file} (${encoding}) 전체 ${total}행, 추출 ${records.length}건, 형식 오류 ${broken}건`);
  }

  const records = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  if (records.length === 0) throw new Error(`${REGIONS[region].district} 기록 없음`);
  if (!records.some((r) => r.status === "closed")) throw new Error("폐업 기록 없음. 다른 파일 필요");
  const asOf = args["as-of"] ?? dates.sort()[0];
  if (!asOf) throw new Error("기준일 열 없음. --as-of YYYY-MM-DD 필요");

  const { records: checked, ...meta } = permitFileSchema.parse({ region, asOf, records });
  const lines = checked.map((r) => JSON.stringify(r)).join(",\n");
  await save(
    `data/permits/${region}.json`,
    `${JSON.stringify(meta).slice(0, -1)},"records":[\n${lines}\n]}\n`,
  );
  const closed = checked.filter((r) => r.status === "closed").length;
  console.log(`저장 ${checked.length}건 (폐업 ${closed}건), 기준일 ${asOf}`);
});
