import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const RssSourceSettings = z
  .strictObject({
    keywords: z.array(Keyword).min(1).max(20),
    excludeKeywords: z.array(Keyword).max(20).optional(),
  })
  .transform(({ keywords, excludeKeywords }) => ({
    keywords: uniq(keywords).toSorted(),
    excludeKeywords: uniq(excludeKeywords ?? []).toSorted(),
  }))
  .meta({
    id: "RssSourceSettings",
  });

export type RssSourceSettings = z.infer<typeof RssSourceSettings>;

export type RssSourceSettingsInput = z.input<typeof RssSourceSettings>;
