import { z } from "zod";
import { FeedInterval } from "../feed/feed-interval.js";
import { RawSourceSettings } from "../source/source-settings.js";

export const UpdateFeedDto = z
  .strictObject({
    settings: RawSourceSettings.optional(),
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  })
  .meta({
    id: "UpdateFeedDto",
  });

export type UpdateFeedDto = z.infer<typeof UpdateFeedDto>;
