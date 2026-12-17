import type {
  FeedCollectionJob,
  FeedCollectionQueue,
} from "../application/ports/feed-collection-queue.js";

export class InMemoryFeedCollectionQueue implements FeedCollectionQueue {
  readonly added: FeedCollectionJob[] = [];

  add(job: FeedCollectionJob): Promise<void> {
    this.added.push(job);
    return Promise.resolve();
  }
}
