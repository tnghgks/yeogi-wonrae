import { readFile } from "node:fs/promises";
import { checkBaseline } from "@/lib/match/baseline";
import { permitFileSchema } from "@/lib/match/permit";
import { REGIONS } from "@/lib/regions";
import { shopsSchema } from "@/lib/shops/schema";
import { type Decision, overridesSchema } from "./lib/build";
import { readArgs, run, save } from "./lib/cli";
import { measure } from "./lib/report";

const readJson = async (path: string) => JSON.parse(await readFile(path, "utf8"));
const cell = (v: string) => v.replaceAll("|", "\\|").replaceAll("\n", " ");
const row = (...cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;

run(async () => {
  const { region } = readArgs();
  const shops = shopsSchema.parse(await readJson(`data/shops/${region}.json`));
  const permits = permitFileSchema.parse(await readJson(`data/permits/${region}.json`));
  const build: { weeks: string[]; decisions: Decision[]; excluded: string[] } = await readJson(
    `.cache/build/${region}.json`,
  );

  const overrides = overridesSchema.parse(await readJson("data/overrides.json"))[region] ?? [];
  const reviewed = Object.fromEntries(overrides.map((o) => [o.name, o.permitId]));
  const metrics = measure(shops, build.decisions);
  const baseline = region === "seoul-seongdong" ? checkBaseline(permits.records, reviewed) : [];
  const passed = [...metrics.map((m) => m.pass), ...baseline.map((b) => b.ok)].every(Boolean);
  const pending = build.decisions.filter((d) => d.status === "review");
  const none = build.decisions.filter((d) => d.status === "none");

  const lines = [
    `# 데이터 판정: ${REGIONS[region].name}`,
    "",
    `**결과: ${passed ? "통과" : "미달"}**`,
    "",
    `- 측정 주: ${build.weeks.join(", ")}`,
    `- 인허가 기준일: ${permits.asOf}`,
    "- 출처: [GenRank.com](https://www.genrank.com), 행정안전부 인허가 기록",
    "",
    "## 수치",
    "",
    row("항목", "값", "기준", "판정"),
    "|---|---|---|---|",
    ...metrics.map((m) => row(m.label, m.value, m.goal, m.pass ? "통과" : "미달")),
    "",
    ...(baseline.length > 0
      ? [
          "## 기준값 대조",
          "",
          row("가게", "일치", "조회 결과"),
          "|---|---|---|",
          ...baseline.map((b) => row(b.name, b.ok ? "일치" : "불일치", b.actual)),
          "",
        ]
      : []),
    `## 확인된 가게 (${shops.length})`,
    "",
    row("가게", "지번주소", "인허가일", "옛 가게"),
    "|---|---|---|---|",
    ...shops.map((s) =>
      row(
        s.name,
        s.address.jibun,
        s.openedOn,
        s.finds
          .map((f) => `${f.name} ${f.openedOn}~${f.closedOn} (${f.relation === "before" ? "먼저" : "이웃"})`)
          .concat(s.hiddenFindCount > 0 ? [`외 ${s.hiddenFindCount}곳`] : [])
          .join(", ") || "없음",
      ),
    ),
    "",
    `## 검토 필요 (${pending.length})`,
    "",
    row("가게", "이유", "후보"),
    "|---|---|---|",
    ...pending.map((d) =>
      row(
        d.name,
        d.reason ?? "",
        (d.candidates ?? [])
          .slice(0, 5)
          .map((c) => `${c.name} ${c.address ?? ""} [${c.id}]`)
          .join(", "),
      ),
    ),
    "",
    `## 후보 없음 (${none.length})`,
    "",
    none.map((d) => d.name).join(", ") || "없음",
    "",
    `## 가게가 아닌 이름 (${build.excluded.length})`,
    "",
    build.excluded.join(", ") || "없음",
    "",
  ];

  const file = region === "seoul-seongdong" ? "docs/DATA-CHECK.md" : `docs/DATA-CHECK-${region}.md`;
  await save(file, lines.join("\n"));
  for (const m of metrics) console.log(`${m.pass ? "통과" : "미달"} ${m.label}: ${m.value}, 기준 ${m.goal}`);
  for (const b of baseline) console.log(`${b.ok ? "일치" : "불일치"} ${b.name}: ${b.actual}`);
  console.log(`기록: ${file}`);
});
