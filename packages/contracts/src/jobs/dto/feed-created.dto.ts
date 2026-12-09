import { z } from "zod";
import { FeedId } from "../model/feed-id.js";

export const FeedCreatedDto = z
  .object({
    id: FeedId,
  })
  .meta({
    id: "FeedCreatedDto",
  });

export type FeedCreatedDto = z.infer<typeof FeedCreatedDto>;
