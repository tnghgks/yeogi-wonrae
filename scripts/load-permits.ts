import { type Permit, permitFileSchema } from "@/lib/match/permit";
import { REGIONS } from "@/lib/regions";
import { readArgs, run, save } from "./lib/cli";
import { fetchPermits, SERVICES } from "./lib/permit-api";
import { readPermits } from "./lib/permits";

run(async () => {
  const args = readArgs();
  const { region, positionals: files } = args;
  const byId = new Map<string, Permit>();
  const dates: string[] = [];
  const add = (records: Permit[], asOf: string | null) => {
    for (const record of records) byId.set(record.id, record);
    if (asOf) dates.push(asOf);
  };

  // CSV 경로를 주면 API 대신 파일 사용
  for (const file of files) {
    const { records, total, broken, asOf, encoding } = await readPermits(file, REGIONS[region].district);
    add(records, asOf);
    console.log(`${file} (${encoding}) 전체 ${total}행, 추출 ${records.length}건, 형식 오류 ${broken}건`);
  }
  if (files.length === 0) {
    const key = process.env.DATA_GO_KR_KEY;
    if (!key) throw new Error("DATA_GO_KR_KEY 필요 (.env.local)");
    for (const service of SERVICES) {
      const { records, total, outside, broken, asOf } = await fetchPermits(service, REGIONS[region], key);
      add(records, asOf);
      console.log(
        `${service.label} 전체 ${total}건, 추출 ${records.length}건, 주소 제외 ${outside}건, 형식 오류 ${broken}건`,
      );
    }
  }

  const records = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  if (records.length === 0) throw new Error(`${REGIONS[region].district} 기록 없음`);
  if (!records.some((r) => r.status === "closed")) throw new Error("폐업 기록 없음");
  const asOf = args["as-of"] ?? dates.sort()[0];
  if (!asOf) throw new Error("기준일 없음. --as-of YYYY-MM-DD 필요");

  const { records: checked, ...meta } = permitFileSchema.parse({ region, asOf, records });
  const lines = checked.map((r) => JSON.stringify(r)).join(",\n");
  await save(
    `data/permits/${region}.json`,
    `${JSON.stringify(meta).slice(0, -1)},"records":[\n${lines}\n]}\n`,
  );
  const closed = checked.filter((r) => r.status === "closed").length;
  console.log(`저장 ${checked.length}건 (폐업 ${closed}건), 기준일 ${asOf}`);
});
