import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { JobsOptions, Queue } from "bullmq";
import { z } from "zod";
import { FeedId } from "@job-manager/contracts/feeds";

export const COLLECT_FEED_QUEUE_NAME = "collect-feed";

export const CollectFeedJobData = z.object({ feedId: FeedId });

export type CollectFeedJobData = z.infer<typeof CollectFeedJobData>;

@Injectable()
export class CollectFeedQueue {
  constructor(@InjectQueue(COLLECT_FEED_QUEUE_NAME) private readonly queue: Queue) {}

  async add(data: CollectFeedJobData): Promise<void> {
    await this.queue.add("collect-feed", data, this.options(data));
  }

  async addBulk(data: readonly CollectFeedJobData[]): Promise<void> {
    if (data.length === 0) return;

    await this.queue.addBulk(
      data.map((item) => ({
        name: "collect-feed",
        data: item,
        opts: this.options(item),
      })),
    );
  }

  private options(data: CollectFeedJobData): JobsOptions {
    return {
      deduplication: { id: data.feedId },
      attempts: 1,
      removeOnComplete: { count: 1000 },
      removeOnFail: { count: 1000 },
    };
  }
}
