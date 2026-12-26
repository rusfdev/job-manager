import { z } from "zod";
import { Keyword } from "../keyword.js";
import { defineSource } from "../source-definition.js";

export const DJINNI_MIN_KEYWORDS = 1;
export const DJINNI_MAX_KEYWORDS = 10;
export const DJINNI_MAX_EXCLUDE_KEYWORDS = 10;

export const DjinniSettings = z
  .strictObject({
    keywords: z.array(Keyword).min(DJINNI_MIN_KEYWORDS).max(DJINNI_MAX_KEYWORDS).readonly(),
    excludeKeywords: z.array(Keyword).max(DJINNI_MAX_EXCLUDE_KEYWORDS).readonly().optional(),
  })
  .readonly()
  .brand("DjinniSettings");
export type DjinniSettings = z.infer<typeof DjinniSettings>;

export const DJINNI = defineSource({
  key: "djinni",
  name: "Djinni",
  settings: DjinniSettings,
});
