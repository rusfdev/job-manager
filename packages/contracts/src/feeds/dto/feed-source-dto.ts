import { z } from "zod";
import { FeedSource } from "../feed/feed-source.js";

export const FeedSourceDto = FeedSource.and(
  z.object({
    name: z.string(),
  }),
).meta({
  id: "FeedSourceDto",
});

export type FeedSourceDto = z.infer<typeof FeedSourceDto>;
