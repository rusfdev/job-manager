import { z } from "zod";

export const RawTelegramSettings = z.strictObject({
  foo: z.string(),
  bar: z.string(),
});

export type RawTelegramSettings = z.infer<typeof RawTelegramSettings>;

export const TelegramSettings = RawTelegramSettings.transform(({ foo, bar }) => {
  return Object.freeze({
    foo,
    bar,
  });
});

export type TelegramSettings = z.infer<typeof TelegramSettings>;
