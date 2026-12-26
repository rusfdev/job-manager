import { z } from "zod";
import { defineSource } from "../source-definition.js";

export const TelegramSettings = z
  .strictObject({
    foo: z.string(),
    bar: z.string(),
  })
  .readonly();
export type TelegramSettings = z.infer<typeof TelegramSettings>;

export const TELEGRAM = defineSource({
  key: "telegram",
  name: "Telegram",
  settings: TelegramSettings,
});
