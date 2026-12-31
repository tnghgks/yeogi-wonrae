import { stat } from "node:fs/promises";
import { resultsSchema } from "@/lib/genrank/schema";
import { LEAVES } from "@/lib/regions";
import { readArgs, run, save } from "./lib/cli";
import { createClient, GenRankError } from "./lib/genrank";

const DAY = 86_400_000;

run(async () => {
  const { region, week, refresh } = readArgs();
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("GENRANK_API_KEY 필요 (.env.local)");
  const get = createClient(key);
  let missing = 0;

  for (const leaf of LEAVES) {
    for (const target of week.length > 0 ? week : [null]) {
      const slug = `${leaf}--${region}`;
      const dir = `.cache/genrank/${region}/${leaf}`;
      const cached = await stat(`${dir}/${target ?? "latest"}.json`).catch(() => null);
      if (cached && !refresh && (target || Date.now() - cached.mtimeMs < DAY)) {
        console.log(`저장본 사용 ${slug} ${target ?? "최신"}`);
        continue;
      }
      try {
        const raw = await get(`/questions/${slug}/results`, target ? { week: target } : {});
        await save(`${dir}/${target ?? "latest"}.json`, JSON.stringify(raw));
        const result = resultsSchema.parse(raw);
        if (!target) await save(`${dir}/${result.week_start}.json`, JSON.stringify(raw));
        const ok = result.responses.filter((r) => r.status === "ok").length;
        console.log(`저장 ${slug} ${result.week_start}, 답변 ${ok}/${result.models.length}`);
      } catch (error) {
        if (!(error instanceof GenRankError) || error.status !== 404) throw error;
        missing++;
        console.warn(`측정 없음 ${slug} ${target ?? "최신"} (${error.code})`);
      }
    }
  }
  if (missing > 0) console.warn(`측정 없음 ${missing}건`);
});
