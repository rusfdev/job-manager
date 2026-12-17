import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";
import type {
  FeedCollectionJob,
  FeedCollectionQueue,
} from "../../application/ports/feed-collection-queue.js";

export const BULL_FEED_COLLECTION_QUEUE_NAME = "feed-collection";

@Injectable()
export class BullFeedCollectionQueue implements FeedCollectionQueue {
  constructor(
    @InjectQueue(BULL_FEED_COLLECTION_QUEUE_NAME)
    private readonly queue: Queue<FeedCollectionJob>,
  ) {}

  async add(job: FeedCollectionJob): Promise<void> {
    await this.queue.add(BULL_FEED_COLLECTION_QUEUE_NAME, job, {
      deduplication: { id: job.feedId },
      attempts: 1,
      removeOnComplete: { count: 1000 },
      removeOnFail: { count: 1000 },
    });
  }
}
