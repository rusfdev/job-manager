import { Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";
import { z } from "zod";
import { type QueueJob, defineQueueSchema } from "@job-manager/common";

export const FEED_SCHEDULER_QUEUE_NAME = "feed-scheduler";

export const FEED_SCHEDULER_QUEUE_SCHEMA = defineQueueSchema({
  "request-due-feed-collections": z.object({}),
});

const REQUEST_DUE_FEED_COLLECTIONS: QueueJob<typeof FEED_SCHEDULER_QUEUE_SCHEMA> = {
  name: "request-due-feed-collections",
  data: {},
};

const REQUEST_DUE_FEED_COLLECTIONS_EVERY_MS = 60_000;

@Injectable()
export class BullmqFeedScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(FEED_SCHEDULER_QUEUE_NAME) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      REQUEST_DUE_FEED_COLLECTIONS.name,
      { every: REQUEST_DUE_FEED_COLLECTIONS_EVERY_MS },
      { ...REQUEST_DUE_FEED_COLLECTIONS, opts: { removeOnComplete: true, removeOnFail: 100 } },
    );
  }
}
