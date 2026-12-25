import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { minutesToMs } from "@job-manager/lib/time";
import { Logger } from "@job-manager/common";
import { COLLECT_FEED_QUEUE_NAME, CollectFeedHandler, CollectFeedJobData } from "../core/index.js";

const CONCURRENCY = 5;
const COLLECT_FEED_TIMEOUT_MS = minutesToMs(5);

@Processor(COLLECT_FEED_QUEUE_NAME, { concurrency: CONCURRENCY })
export class CollectFeedProcessor extends WorkerHost {
  constructor(
    private readonly collectFeed: CollectFeedHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const { feedId } = CollectFeedJobData.parse(job.data);

    const result = await this.collectFeed.execute({
      feedId,
      signal: AbortSignal.timeout(COLLECT_FEED_TIMEOUT_MS),
    });

    if (!result.isOk) {
      this.logger.warn({ feedId, error: result.error });
    }
  }
}
