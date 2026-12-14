import { uniq } from "lodash-es";
import { z } from "zod";
import { KeywordSchema } from "../keyword.js";

export const DjinniSourceSettingsSchema = z
  .strictObject({
    keywords: z.array(KeywordSchema).min(1).max(20),
    excludeKeywords: z.array(KeywordSchema).max(20).optional(),
  })
  .transform(({ keywords, excludeKeywords }) => {
    return Object.freeze({
      keywords: Object.freeze(uniq(keywords).toSorted()),
      excludeKeywords: Object.freeze(uniq(excludeKeywords ?? []).toSorted()),
    });
  })
  .meta({
    id: "DjinniSourceSettings",
  });

export type DjinniSourceSettings = z.infer<typeof DjinniSourceSettingsSchema>;

export type DjinniSourceSettingsInput = z.input<typeof DjinniSourceSettingsSchema>;
