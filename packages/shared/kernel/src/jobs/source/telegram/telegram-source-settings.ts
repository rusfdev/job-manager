import { uniq } from "lodash-es";
import { z } from "zod";
import { KeywordSchema } from "../keyword.js";

export const TelegramSourceSettingsSchema = z
  .strictObject({
    keywords: z.array(KeywordSchema).min(1).max(20),
  })
  .transform(({ keywords }) => {
    return Object.freeze({
      keywords: Object.freeze(uniq(keywords).toSorted()),
    });
  })
  .meta({ id: "TelegramSourceSettings" });

export type TelegramSourceSettings = z.infer<typeof TelegramSourceSettingsSchema>;

export type TelegramSourceSettingsInput = z.input<typeof TelegramSourceSettingsSchema>;
