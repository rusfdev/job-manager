import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { Logger } from "@job-manager/platform";
import { COLLECT_FEED_QUEUE_NAME, CollectFeedHandler, CollectFeedJobData } from "../core/index.js";

const CONCURRENCY = 5;
const COLLECT_FEED_TIMEOUT_MS = 300_000;

@Processor(COLLECT_FEED_QUEUE_NAME, { concurrency: CONCURRENCY })
export class CollectFeedProcessor extends WorkerHost {
  constructor(
    private readonly collectFeed: CollectFeedHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const parsed = CollectFeedJobData.safeParse(job.data);
    if (!parsed.success) {
      this.logger.error({
        queue: COLLECT_FEED_QUEUE_NAME,
        jobId: job.id,
        name: job.name,
        issues: parsed.error.issues,
      });
      return;
    }

    const { feedId } = parsed.data;
    const result = await this.collectFeed.execute({
      feedId,
      signal: AbortSignal.timeout(COLLECT_FEED_TIMEOUT_MS),
    });
    if (!result.isOk) throw result.error;

    this.logger.debug({ feedId, ...result.value });
  }
}
