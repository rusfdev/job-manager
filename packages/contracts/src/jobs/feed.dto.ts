import { z } from "zod";
import { FeedId, SourceKey } from "@job-manager/kernel";

export const FeedDto = z
  .object({
    id: FeedId,
    sourceKey: SourceKey,
    keywords: z.array(z.string()),
    excludeKeywords: z.array(z.string()),
    active: z.boolean(),
    createdAt: z.iso.datetime(),
  })
  .meta({
    id: "FeedDto",
  });

export type FeedDto = z.infer<typeof FeedDto>;
