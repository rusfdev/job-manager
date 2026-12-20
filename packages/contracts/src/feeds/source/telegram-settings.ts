import { z } from "zod";

export const TelegramSettings = z.strictObject({
  foo: z.string(),
  bar: z.string(),
});

export type TelegramSettings = z.infer<typeof TelegramSettings>;
