import type { UnionToTuple, ValueOf } from "type-fest";
import { z } from "zod";
import { DjinniSettings } from "./djinni-settings.js";
import { TelegramSettings } from "./telegram-settings.js";

export const SOURCES = {
  djinni: {
    name: "Djinni",
    settingsSchema: DjinniSettings,
  },
  telegram: {
    name: "Telegram",
    settingsSchema: TelegramSettings,
  },
} satisfies Record<string, { name: string; settingsSchema: z.ZodType }>;

export type Sources = typeof SOURCES;

export const SourceKey = z
  .enum(Object.keys(SOURCES) as UnionToTuple<keyof typeof SOURCES>)
  .meta({ id: "SourceKey" });
export type SourceKey = z.infer<typeof SourceKey>;

export const SourceSettings = z.union(
  Object.values(SOURCES).map(({ settingsSchema }) => settingsSchema) as UnionToTuple<
    ValueOf<Sources>["settingsSchema"]
  >,
);
export type SourceSettings = z.infer<typeof SourceSettings>;
export type SourceSettingsOf<K extends SourceKey> = z.infer<Sources[K]["settingsSchema"]>;
