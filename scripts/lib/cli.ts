import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { isRegion } from "@/lib/regions";

export function readArgs() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      region: { type: "string", default: "seoul-seongdong" },
      week: { type: "string", multiple: true, default: [] },
      "as-of": { type: "string" },
      refresh: { type: "boolean", default: false },
    },
  });
  if (!isRegion(values.region)) throw new Error(`지원하지 않는 동네: ${values.region}`);
  return { ...values, region: values.region, positionals };
}

export async function save(path: string, content: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, content);
  await rename(`${path}.tmp`, path);
}

export function run(main: () => Promise<void>) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
