import { z } from "zod";

export const FeedInterval = z
  .enum({
    "15m": 15,
    "30m": 30,
    "1h": 60,
    "3h": 180,
    "6h": 360,
    "12h": 720,
    "24h": 1440,
  })
  .meta({
    id: "FeedInterval",
  });

export type FeedInterval = z.infer<typeof FeedInterval>;

export const DEFAULT_FEED_INTERVAL = FeedInterval.enum["1h"];
