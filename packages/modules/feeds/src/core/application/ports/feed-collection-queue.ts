import { z } from "zod";
import { FeedId } from "@job-manager/contracts/feeds";

export const FEED_COLLECTION_QUEUE = Symbol("FeedCollectionQueue");

export const FeedCollectionJob = z.object({ feedId: FeedId });
export type FeedCollectionJob = z.infer<typeof FeedCollectionJob>;

export interface FeedCollectionQueue {
  add(job: FeedCollectionJob): Promise<void>;
}
