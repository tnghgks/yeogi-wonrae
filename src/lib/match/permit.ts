import { z } from "zod";

const date = z.iso.date();

export const permitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  status: z.enum(["open", "closed", "other"]),
  openedOn: date.nullable(),
  closedOn: date.nullable(),
  jibun: z.string().nullable(),
  road: z.string().nullable(),
  kind: z.string().nullable(),
  area: z.number().positive().nullable(),
});

export const permitFileSchema = z.object({
  region: z.string(),
  asOf: date,
  records: z.array(permitSchema),
});

export type Permit = z.infer<typeof permitSchema>;
export type PermitFile = z.infer<typeof permitFileSchema>;
