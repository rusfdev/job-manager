import type { FeedId } from "@job-manager/contracts/feeds";

export const FEED_COLLECTION_QUEUE = Symbol("FeedCollectionQueue");

export interface FeedCollectionQueue {
  enqueue(feedId: FeedId): Promise<void>;
}
