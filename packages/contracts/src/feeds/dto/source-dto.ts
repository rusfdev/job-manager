import { z } from "zod";
import { SourceKey } from "../source/source.js";

export const SourceDto = z
  .object({
    key: SourceKey,
    name: z.string(),
  })
  .meta({
    id: "SourceDto",
  });

export type SourceDto = z.infer<typeof SourceDto>;
