import { z } from "zod";
import { FeedId } from "../model/feed-id.js";
import { SourceKey } from "../model/source-key.js";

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
