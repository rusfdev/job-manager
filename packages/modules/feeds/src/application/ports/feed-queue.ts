import { z } from "zod";
import { type Queue, defineQueueSchema } from "@job-manager/common";
import { FeedId } from "@job-manager/contracts/feeds";

export const FEED_QUEUE = Symbol("FeedQueue");

export const FEED_QUEUE_SCHEMA = defineQueueSchema({
  "collect-feed": z.object({ feedId: FeedId }),
});

export interface FeedQueue extends Queue<typeof FEED_QUEUE_SCHEMA> {}
