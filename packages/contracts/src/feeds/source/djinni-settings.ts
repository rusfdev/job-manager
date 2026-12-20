import { z } from "zod";
import { Keyword } from "./keyword.js";

export const DjinniSettings = z.strictObject({
  keywords: z.array(Keyword).min(1).max(20),
  excludeKeywords: z.array(Keyword).max(20).optional(),
});

export type DjinniSettings = z.infer<typeof DjinniSettings>;
