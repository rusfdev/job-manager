import { z } from "zod";
import { FeedInterval } from "../feed/feed-interval.js";
import { SourceKey } from "../source/source-key.js";
import { SOURCE_SETTINGS } from "../source/source-settings.js";

function createFeedVariant<K extends SourceKey>(sourceKey: K) {
  return z.object({
    sourceKey: z.literal(sourceKey),
    settings: SOURCE_SETTINGS[sourceKey].raw as (typeof SOURCE_SETTINGS)[K]["raw"],
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  });
}

type CreateFeedVariant = {
  [K in SourceKey]: ReturnType<typeof createFeedVariant<K>>;
}[SourceKey];

export const CreateFeedDto = z
  .discriminatedUnion(
    "sourceKey",
    SourceKey.options.map(createFeedVariant) as [CreateFeedVariant, ...CreateFeedVariant[]],
  )
  .meta({
    id: "CreateFeedDto",
  });

export type CreateFeedDto = z.infer<typeof CreateFeedDto>;
