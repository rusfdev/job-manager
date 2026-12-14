import { z } from "zod";
import { DjinniSourceSettingsSchema } from "./djinni/djinni-source-settings.js";
import { SourceKey } from "./source-key.js";
import { TelegramSourceSettingsSchema } from "./telegram/telegram-source-settings.js";

export const SOURCE_SETTINGS_SCHEMAS = {
  [SourceKey.DJINNI]: DjinniSourceSettingsSchema,
  [SourceKey.TELEGRAM]: TelegramSourceSettingsSchema,
} satisfies Record<SourceKey, z.ZodType>;

export const SourceSettingsSchema = z.union(Object.values(SOURCE_SETTINGS_SCHEMAS));

export type SourceSettings = z.infer<typeof SourceSettingsSchema>;

export type SourceSettingsOf<K extends SourceKey> = {
  [P in SourceKey]: z.infer<(typeof SOURCE_SETTINGS_SCHEMAS)[P]>;
}[K];
