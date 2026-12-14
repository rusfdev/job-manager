import type { ValueOf } from "type-fest";
import { z } from "zod";

export const SourceKey = {
  DJINNI: "djinni",
  TELEGRAM: "telegram",
} as const;

export type SourceKey = ValueOf<typeof SourceKey>;

export const SourceKeySchema = z.enum(SourceKey).meta({ id: "SourceKey" });
