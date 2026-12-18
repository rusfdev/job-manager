import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { assertNever } from "@job-manager/lib";
import type { FeedId } from "@job-manager/contracts/feeds";
import { Logger } from "@job-manager/platform";
import { CollectFeedHandler } from "../../application/commands/collect-feed.js";
import { FEED_QUEUE_SCHEMA } from "../../application/ports/feed-queue.js";
import { FEED_QUEUE_NAME } from "../../infrastructure/queues/bullmq-feed-queue.js";

const CONCURRENCY = 5;
const COLLECT_FEED_TIMEOUT_MS = 300_000;

@Processor(FEED_QUEUE_NAME, { concurrency: CONCURRENCY })
export class FeedProcessor extends WorkerHost {
  constructor(
    private readonly collectFeed: CollectFeedHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const parsed = FEED_QUEUE_SCHEMA.safeParse({ name: job.name, data: job.data });
    if (!parsed.success) {
      this.logger.error({
        queue: FEED_QUEUE_NAME,
        jobId: job.id,
        name: job.name,
        issues: parsed.error.issues,
      });
      return;
    }

    const message = parsed.data;
    switch (message.name) {
      case "collect-feed":
        await this.handleCollectFeed(message.data.feedId);
        return;
      default:
        return assertNever(message.name);
    }
  }

  private async handleCollectFeed(feedId: FeedId): Promise<void> {
    const result = await this.collectFeed.execute({
      feedId,
      signal: AbortSignal.timeout(COLLECT_FEED_TIMEOUT_MS),
    });
    if (!result.isOk) throw result.error;

    this.logger.debug({ feedId, ...result.value });
  }
}
