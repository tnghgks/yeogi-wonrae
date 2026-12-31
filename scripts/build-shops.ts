import { readdir, readFile } from "node:fs/promises";
import { resultsSchema } from "@/lib/genrank/schema";
import { permitFileSchema } from "@/lib/match/permit";
import { LEAVES } from "@/lib/regions";
import { shopsSchema } from "@/lib/shops/schema";
import { buildShops, overridesSchema } from "./lib/build";
import { readArgs, run, save } from "./lib/cli";

const readJson = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, "utf8"));

run(async () => {
  const { region } = readArgs();
  const results = [];
  for (const leaf of LEAVES) {
    const dir = `.cache/genrank/${region}/${leaf}`;
    for (const file of await readdir(dir).catch(() => [])) {
      if (/^\d{4}-\d{2}-\d{2}\.json$/.test(file)) {
        results.push(resultsSchema.parse(await readJson(`${dir}/${file}`)));
      }
    }
  }
  if (results.length === 0) throw new Error("GenRank 저장본 없음. data:fetch 먼저 실행");

  const permits = permitFileSchema.parse(await readJson(`data/permits/${region}.json`));
  const overrides = overridesSchema.parse(await readJson("data/overrides.json"))[region] ?? [];
  const path = `data/shops/${region}.json`;
  const previous = shopsSchema.parse(
    await readJson(path).catch((e: NodeJS.ErrnoException) => {
      if (e.code === "ENOENT") return [];
      throw e;
    }),
  );

  const { shops, decisions, excluded } = buildShops({ results, permits, overrides, previous });
  await save(path, `${JSON.stringify(shopsSchema.parse(shops), null, 2)}\n`);
  await save(
    `.cache/build/${region}.json`,
    JSON.stringify({ weeks: [...new Set(results.map((r) => r.week_start))].sort(), decisions, excluded }),
  );
  console.log(`가게 ${shops.length}곳 저장, 검토 필요 ${decisions.filter((d) => d.status === "review").length}곳`);
});
