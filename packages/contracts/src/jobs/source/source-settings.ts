import { z } from "zod";
import { DjinniSourceSettings } from "./djinni/djinni-source-settings.js";
import type { SourceKey } from "./source-key.js";
import { TelegramSourceSettings } from "./telegram/telegram-source-settings.js";

export const SOURCE_SETTINGS_BY_KEY = {
  djinni: DjinniSourceSettings,
  telegram: TelegramSourceSettings,
} satisfies Record<SourceKey, z.ZodType>;

export const SourceSettings = z.union(Object.values(SOURCE_SETTINGS_BY_KEY));

export type SourceSettings = z.infer<typeof SourceSettings>;

export type SourceSettingsOf<K extends SourceKey> = {
  [P in SourceKey]: z.infer<(typeof SOURCE_SETTINGS_BY_KEY)[P]>;
}[K];
