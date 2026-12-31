import { z } from "zod";

export const resultsSchema = z.object({
  question: z.object({ slug: z.string(), text: z.string() }),
  week_start: z.iso.date(),
  models: z.array(z.object({ model_id: z.string(), name: z.string() })),
  responses: z.array(
    z.object({
      model_id: z.string(),
      status: z.string(),
      response_text: z.string().nullish(),
      entities: z.array(z.object({ name: z.string(), role: z.string().nullish() })).nullish(),
    }),
  ),
});

export type Results = z.infer<typeof resultsSchema>;
