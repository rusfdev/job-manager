import { z } from "zod";
import { DjinniSettings, RawDjinniSettings } from "./djinni/djinni-settings.js";
import type { SourceKey } from "./source-key.js";
import { RawTelegramSettings, TelegramSettings } from "./telegram/telegram-settings.js";

export const SOURCE_SETTINGS_SCHEMAS = {
  djinni: {
    raw: RawDjinniSettings,
    settings: DjinniSettings,
  },
  telegram: {
    raw: RawTelegramSettings,
    settings: TelegramSettings,
  },
} satisfies Record<SourceKey, { raw: z.ZodType; settings: z.ZodType }>;

export type RawSourceSettingsOf<K extends SourceKey> = {
  [P in SourceKey]: z.infer<(typeof SOURCE_SETTINGS_SCHEMAS)[P]["raw"]>;
}[K];

export type SourceSettingsOf<K extends SourceKey> = {
  [P in SourceKey]: z.infer<(typeof SOURCE_SETTINGS_SCHEMAS)[P]["settings"]>;
}[K];

export const RawSourceSettings = z.union(
  Object.values(SOURCE_SETTINGS_SCHEMAS).map(({ raw }) => raw),
);

export type RawSourceSettings = z.infer<typeof RawSourceSettings>;

export type SourceSettings = SourceSettingsOf<SourceKey>;
