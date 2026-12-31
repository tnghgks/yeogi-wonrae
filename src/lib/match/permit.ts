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
  // 영업 중인 가게의 경도, 위도
  location: z.tuple([z.number(), z.number()]).nullable().default(null),
});

export const permitFileSchema = z.object({
  region: z.string(),
  asOf: date,
  records: z.array(permitSchema),
});

export type Permit = z.infer<typeof permitSchema>;
export type PermitFile = z.infer<typeof permitFileSchema>;
