import { z } from "zod";

// 도형 하나는 여러 조각, 조각은 바깥선과 구멍, 선은 x, y가 번갈아 나오는 목록. 단위 10m
const shape = z.array(z.array(z.array(z.number().int()).min(6)).min(1)).min(1);
const zone = z.object({ code: z.string(), name: z.string().min(1), shape });

export const seoulSchema = z.object({
  source: z.string(),
  asOf: z.iso.date(),
  districts: z.array(zone.extend({ dongs: z.array(zone).min(1) })).length(25),
});

export type Shape = z.infer<typeof shape>;
export type Zone = z.infer<typeof zone>;
export type District = z.infer<typeof seoulSchema>["districts"][number];

export const UNITS_PER_KM = 100;
