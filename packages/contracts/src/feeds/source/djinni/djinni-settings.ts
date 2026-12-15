import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const RawDjinniSettings = z.strictObject({
  keywords: z.array(Keyword).min(1).max(20),
  excludeKeywords: z.array(Keyword).max(20).optional(),
});

export type RawDjinniSettings = z.infer<typeof RawDjinniSettings>;

export const DjinniSettings = RawDjinniSettings.transform(({ keywords, excludeKeywords }) => {
  return Object.freeze({
    keywords: Object.freeze(uniq(keywords).toSorted()),
    excludeKeywords: Object.freeze(uniq(excludeKeywords ?? []).toSorted()),
  });
});

export type DjinniSettings = z.infer<typeof DjinniSettings>;
