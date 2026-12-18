import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { JobsOptions, Queue } from "bullmq";
import type { QueueJob } from "@job-manager/common";
import type { FEED_QUEUE_SCHEMA, FeedQueue } from "../../application/ports/feed-queue.js";

export const FEED_QUEUE_NAME = "feed";

type FeedQueueJob = QueueJob<typeof FEED_QUEUE_SCHEMA>;

@Injectable()
export class BullmqFeedQueue implements FeedQueue {
  constructor(@InjectQueue(FEED_QUEUE_NAME) private readonly queue: Queue) {}

  async add(job: FeedQueueJob): Promise<void> {
    await this.queue.add(job.name, job.data, this.options(job));
  }

  async addBulk(jobs: readonly FeedQueueJob[]): Promise<void> {
    if (jobs.length === 0) return;

    await this.queue.addBulk(
      jobs.map((job) => ({ name: job.name, data: job.data, opts: this.options(job) })),
    );
  }

  private options(job: FeedQueueJob): JobsOptions {
    return {
      deduplication: { id: job.data.feedId },
      attempts: 1,
      removeOnComplete: { count: 1000 },
      removeOnFail: { count: 1000 },
    };
  }
}
