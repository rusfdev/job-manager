import { z } from "zod";
import { FeedInterval } from "../feed/feed-interval.js";
import { FeedSource } from "../feed/feed-source.js";

export const CreateFeedDto = z
  .object({
    source: FeedSource,
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  })
  .meta({
    id: "CreateFeedDto",
  });

export type CreateFeedDto = z.infer<typeof CreateFeedDto>;
