import { z } from "zod";

const date = z.iso.date();

export const findSchema = z.object({
  permitId: z.string(),
  name: z.string().min(1),
  openedOn: date,
  closedOn: date,
  kind: z.string().nullable(),
  area: z.number().nullable(),
  floor: z.string().nullable(),
  relation: z.enum(["before", "neighbor"]),
});

export const pickSchema = z.object({
  questionSlug: z.string(),
  question: z.string(),
  weekStart: date,
  models: z.array(z.string()).min(1),
  quote: z.object({ model: z.string(), text: z.string().min(1) }).nullable(),
});

export const shopSchema = z.object({
  slug: z.string().min(1),
  region: z.string(),
  name: z.string().min(1),
  address: z.object({ jibun: z.string(), road: z.string().nullable() }),
  location: z.tuple([z.number(), z.number()]).nullable().default(null),
  permitId: z.string(),
  openedOn: date,
  picks: z.array(pickSchema).min(1),
  finds: z.array(findSchema).max(4),
  hiddenFindCount: z.number().int().nonnegative(),
  permitsAsOf: date,
});

export const shopsSchema = z.array(shopSchema).superRefine((shops, ctx) => {
  for (const field of ["slug", "permitId"] as const) {
    if (new Set(shops.map((s) => s[field])).size !== shops.length) {
      ctx.addIssue({ code: "custom", message: `${field} 중복` });
    }
  }
});

export type Find = z.infer<typeof findSchema>;
export type Pick = z.infer<typeof pickSchema>;
export type Shop = z.infer<typeof shopSchema>;
