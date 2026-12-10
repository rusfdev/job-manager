import { z } from "zod";
import { RssSourceSettingsSchema } from "./rss/rss-source-settings.js";
import { SourceType } from "./source-type.js";
import { WebsiteSourceSettingsSchema } from "./website/website-source-settings.js";

export const SOURCE_SETTINGS_SCHEMAS = {
  [SourceType.RSS]: RssSourceSettingsSchema,
  [SourceType.WEBSITE]: WebsiteSourceSettingsSchema,
} satisfies Record<SourceType, z.ZodType>;

export const SourceSettingsSchema = z.union(Object.values(SOURCE_SETTINGS_SCHEMAS));

export type SourceSettings = z.infer<typeof SourceSettingsSchema>;

export type SourceSettingsOfType<T extends SourceType> = {
  [K in SourceType]: z.infer<(typeof SOURCE_SETTINGS_SCHEMAS)[K]>;
}[T];
