import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const DjinniSourceSettings = z
  .strictObject({
    keywords: z.array(Keyword).min(1).max(20),
    excludeKeywords: z.array(Keyword).max(20).optional(),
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

export type DjinniSourceSettings = z.infer<typeof DjinniSourceSettings>;

export type DjinniSourceSettingsInput = z.input<typeof DjinniSourceSettings>;
