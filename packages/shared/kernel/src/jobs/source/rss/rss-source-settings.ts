import { uniq } from "lodash-es";
import { z } from "zod";
import { KeywordSchema } from "../keyword.js";

export const RssSourceSettingsSchema = z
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
    id: "RssSourceSettings",
  });

export type RssSourceSettings = z.infer<typeof RssSourceSettingsSchema>;

export type RssSourceSettingsInput = z.input<typeof RssSourceSettingsSchema>;
