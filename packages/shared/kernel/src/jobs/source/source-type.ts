import type { ValueOf } from "type-fest";
import { z } from "zod";

export const SourceType = {
  RSS: "rss",
  WEBSITE: "website",
} as const;

export type SourceType = ValueOf<typeof SourceType>;

export const SourceTypeSchema = z.enum(SourceType).meta({ id: "SourceType" });
