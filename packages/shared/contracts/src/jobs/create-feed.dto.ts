import { z } from "zod";
import { Keyword, SourceKey } from "@job-manager/kernel";

export const CreateFeedDto = z
  .object({
    sourceKey: SourceKey,
    keywords: z.array(Keyword).min(1).max(20),
    excludeKeywords: z.array(Keyword).max(20).optional(),
  })
  .meta({
    id: "CreateFeedDto",
  });

export type CreateFeedDto = z.infer<typeof CreateFeedDto>;
