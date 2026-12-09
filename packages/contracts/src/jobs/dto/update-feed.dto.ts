import { z } from "zod";
import { Keyword } from "../model/keyword.js";

export const UpdateFeedDto = z
  .object({
    keywords: z.array(Keyword).min(1).max(20),
    excludeKeywords: z.array(Keyword).max(20).optional(),
  })
  .meta({
    id: "UpdateFeedDto",
  });

export type UpdateFeedDto = z.infer<typeof UpdateFeedDto>;
