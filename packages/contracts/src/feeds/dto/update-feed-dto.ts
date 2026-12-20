import { z } from "zod";
import { FeedInterval } from "../feed/feed-interval.js";
import { SourceSettings } from "../source/source.js";

export const UpdateFeedDto = z
  .object({
    settings: SourceSettings.optional(),
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  })
  .meta({
    id: "UpdateFeedDto",
  });

export type UpdateFeedDto = z.infer<typeof UpdateFeedDto>;
