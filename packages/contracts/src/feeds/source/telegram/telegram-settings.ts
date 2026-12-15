import { uniq } from "lodash-es";
import { z } from "zod";
import { Keyword } from "../keyword.js";

export const RawTelegramSettings = z.strictObject({
  keywords: z.array(Keyword).min(1).max(20),
});

export type RawTelegramSettings = z.infer<typeof RawTelegramSettings>;

export const TelegramSettings = RawTelegramSettings.transform(({ keywords }) => {
  return Object.freeze({
    keywords: Object.freeze(uniq(keywords).toSorted()),
  });
});

export type TelegramSettings = z.infer<typeof TelegramSettings>;
