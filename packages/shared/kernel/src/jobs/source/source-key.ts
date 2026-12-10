import { z } from "zod";

export const SourceKeySchema = z
  .string()
  .min(1)
  .max(50)
  .brand("SourceKey")
  .meta({ id: "SourceKey" });

export type SourceKey = z.infer<typeof SourceKeySchema>;
