import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedCollectionQueue } from "../application/ports/feed-collection-queue.port.js";

export class InMemoryFeedCollectionQueue implements FeedCollectionQueue {
  readonly enqueued: FeedId[] = [];

  enqueue(feedId: FeedId): Promise<void> {
    this.enqueued.push(feedId);
    return Promise.resolve();
  }
}
