import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedCollectionQueue } from "../../application/ports/feed-collection-queue.port.js";
import { COLLECT_JOB, type CollectJobData, FEEDS_COLLECT_QUEUE } from "./feed-queues.js";

@Injectable()
export class BullMqFeedCollectionQueue implements FeedCollectionQueue {
  constructor(
    @InjectQueue(FEEDS_COLLECT_QUEUE)
    private readonly queue: Queue<CollectJobData, unknown, typeof COLLECT_JOB>,
  ) {}

  async enqueue(feedId: FeedId): Promise<void> {
    await this.queue.add(
      COLLECT_JOB,
      { feedId },
      {
        deduplication: { id: feedId },
        attempts: 1,
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 1000 },
      },
    );
  }
}
