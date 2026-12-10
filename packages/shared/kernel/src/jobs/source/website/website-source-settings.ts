import { uniq } from "lodash-es";
import { z } from "zod";
import { KeywordSchema } from "../keyword.js";

export const WebsiteSourceSettingsSchema = z
  .strictObject({
    keywords: z.array(KeywordSchema).min(1).max(20),
  })
  .transform(({ keywords }) => {
    return Object.freeze({
      keywords: Object.freeze(uniq(keywords).toSorted()),
    });
  })
  .meta({ id: "WebsiteSourceSettings" });

export type WebsiteSourceSettings = z.infer<typeof WebsiteSourceSettingsSchema>;

export type WebsiteSourceSettingsInput = z.input<typeof WebsiteSourceSettingsSchema>;
