import type { QueueJob } from "@job-manager/common";
import type { FEED_QUEUE_SCHEMA, FeedQueue } from "../application/ports/feed-queue.js";

type FeedQueueJob = QueueJob<typeof FEED_QUEUE_SCHEMA>;

export class InMemoryFeedQueue implements FeedQueue {
  readonly added: FeedQueueJob[] = [];

  add(job: FeedQueueJob): Promise<void> {
    this.added.push(job);
    return Promise.resolve();
  }

  addBulk(jobs: readonly FeedQueueJob[]): Promise<void> {
    this.added.push(...jobs);
    return Promise.resolve();
  }
}
