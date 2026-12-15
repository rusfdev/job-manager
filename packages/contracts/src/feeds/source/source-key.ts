import { z } from "zod";

export const SourceKey = z.enum(["djinni", "telegram"]).meta({ id: "SourceKey" });

export type SourceKey = z.infer<typeof SourceKey>;
