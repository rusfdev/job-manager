import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const TelegramSourceSettings = z
  .strictObject({
    keywords: z.array(Keyword).min(1).max(20),
  })
  .transform(({ keywords }) => {
    return Object.freeze({
      keywords: Object.freeze(uniq(keywords).toSorted()),
    });
  })
  .meta({
    id: "TelegramSourceSettings",
  });

export type TelegramSourceSettings = z.infer<typeof TelegramSourceSettings>;

export type TelegramSourceSettingsInput = z.input<typeof TelegramSourceSettings>;
