import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const WebsiteSourceSettings = z
  .strictObject({
    keywords: z.array(Keyword).min(1).max(20),
  })
  .transform(({ keywords }) => ({
    keywords: uniq(keywords).toSorted(),
  }))
  .meta({
    id: "WebsiteSourceSettings",
  });

export type WebsiteSourceSettings = z.infer<typeof WebsiteSourceSettings>;

export type WebsiteSourceSettingsInput = z.input<typeof WebsiteSourceSettings>;
