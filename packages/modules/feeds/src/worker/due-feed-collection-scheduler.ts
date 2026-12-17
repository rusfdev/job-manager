import { Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";

export const DUE_FEED_COLLECTION_QUEUE_NAME = "due-feed-collection";
const REQUEST_DUE_FEED_COLLECTIONS_JOB = "request-due-feed-collections";
const EVERY_MS = 60_000;

@Injectable()
export class DueFeedCollectionScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(DUE_FEED_COLLECTION_QUEUE_NAME) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      DUE_FEED_COLLECTION_QUEUE_NAME,
      { every: EVERY_MS },
      {
        name: REQUEST_DUE_FEED_COLLECTIONS_JOB,
        opts: { removeOnComplete: true, removeOnFail: 100 },
      },
    );
  }
}
