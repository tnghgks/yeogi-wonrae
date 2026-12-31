import { z } from "zod";
import { collectShops } from "@/lib/genrank/entities";
import type { Results } from "@/lib/genrank/schema";
import { addressKey } from "@/lib/match/address";
import { findCurrent, type MatchResult } from "@/lib/match/current";
import { findFormer } from "@/lib/match/finds";
import { cleanName } from "@/lib/match/name";
import type { Permit, PermitFile } from "@/lib/match/permit";
import type { Pick, Shop } from "@/lib/shops/schema";

export const overridesSchema = z.record(
  z.string(),
  z.array(
    z.object({
      name: z.string().min(1),
      permitId: z.string().min(1).nullable(), // null이면 공개 제외
      evidence: z.string().min(1),
      checkedOn: z.iso.date(),
    }),
  ),
);
export type Override = z.infer<typeof overridesSchema>[string][number];

export type Decision = {
  name: string;
  status: "confirmed" | "reviewed" | "review" | "none" | "rejected";
  permitId?: string;
  reason?: string;
  candidates?: { id: string; name: string; address: string | null; openedOn: string | null }[];
};

const nameKey = (name: string) => {
  const { base, branch } = cleanName(name);
  return `${base}/${branch ?? ""}`;
};

function mergePicks(a: Pick[], b: Pick[]): Pick[] {
  const merged = new Map(a.map((p) => [p.questionSlug, p]));
  for (const pick of b) {
    const prev = merged.get(pick.questionSlug);
    if (!prev || prev.weekStart < pick.weekStart) merged.set(pick.questionSlug, pick);
    else if (prev.weekStart === pick.weekStart) {
      merged.set(pick.questionSlug, {
        ...prev,
        models: [...new Set([...prev.models, ...pick.models])].sort(),
        quote: prev.quote ?? pick.quote,
      });
    }
  }
  return [...merged.values()].sort((x, y) => x.questionSlug.localeCompare(y.questionSlug));
}

export function buildShops(input: {
  results: Results[];
  permits: PermitFile;
  overrides: Override[];
  previous: Shop[];
}) {
  const { records, region, asOf } = input.permits;
  const byId = new Map(records.map((p) => [p.id, p]));
  const overrides = new Map(input.overrides.map((o) => [nameKey(o.name), o]));
  const { shops: recommended, excluded } = collectShops(input.results);
  const decisions: Decision[] = [];
  const matched = new Map<string, { name: string; permit: Permit; picks: Pick[] }>();

  for (const { name, picks } of recommended) {
    const override = overrides.get(nameKey(name));
    if (override?.permitId === null) {
      decisions.push({ name, status: "rejected", reason: override.evidence });
      continue;
    }
    let match: MatchResult;
    if (override) {
      const permit = byId.get(override.permitId!);
      if (!permit || permit.status !== "open" || !permit.openedOn || !addressKey(permit.jibun, permit.road)) {
        throw new Error(`overrides 확인 필요: ${name} (${override.permitId})`);
      }
      match = { status: "confirmed", permit };
    } else {
      match = findCurrent(name, records);
    }

    if (match.status !== "confirmed") {
      decisions.push({
        name,
        status: match.status,
        ...(match.status === "review" && {
          reason: match.reason,
          candidates: match.candidates.map((p) => ({
            id: p.id,
            name: p.name,
            address: p.jibun ?? p.road,
            openedOn: p.openedOn,
          })),
        }),
      });
      continue;
    }
    const { permit } = match;
    const prev = matched.get(permit.id);
    matched.set(permit.id, {
      name: prev?.name ?? name,
      permit,
      picks: prev ? mergePicks(prev.picks, picks) : picks,
    });
    if (!prev) decisions.push({ name, status: override ? "reviewed" : "confirmed", permitId: permit.id });
  }

  const slugs = new Map(input.previous.map((s) => [s.permitId, s.slug]));
  const used = new Set(slugs.values());
  const shops = [...matched.values()]
    .sort((a, b) => a.permit.id.localeCompare(b.permit.id))
    .map(({ name, permit, picks }): Shop => {
      let slug = slugs.get(permit.id);
      if (!slug) {
        const { base, branch } = cleanName(name);
        slug = [base, `${base}-${branch}`, `${base}-${permit.id}`].find(
          (s, i) => !used.has(s) && (i !== 1 || branch),
        )!;
        used.add(slug);
      }
      return {
        slug,
        region,
        name,
        address: { jibun: permit.jibun ?? permit.road!, road: permit.road },
        location: permit.location,
        permitId: permit.id,
        openedOn: permit.openedOn!,
        picks,
        ...findFormer(permit, records),
        permitsAsOf: asOf,
      };
    });
  return { shops, decisions, excluded };
}
