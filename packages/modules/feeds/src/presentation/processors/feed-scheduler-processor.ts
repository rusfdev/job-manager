import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { assertNever } from "@job-manager/lib";
import { Logger } from "@job-manager/platform";
import { RequestDueFeedCollectionsHandler } from "../../application/commands/request-due-feed-collections.js";
import {
  FEED_SCHEDULER_QUEUE_NAME,
  FEED_SCHEDULER_QUEUE_SCHEMA,
} from "../../infrastructure/queues/bullmq-feed-scheduler.js";

const CONCURRENCY = 1;

@Processor(FEED_SCHEDULER_QUEUE_NAME, { concurrency: CONCURRENCY })
export class FeedSchedulerProcessor extends WorkerHost {
  constructor(
    private readonly requestDueFeedCollections: RequestDueFeedCollectionsHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const parsed = FEED_SCHEDULER_QUEUE_SCHEMA.safeParse({ name: job.name, data: job.data });
    if (!parsed.success) {
      this.logger.error({
        queue: FEED_SCHEDULER_QUEUE_NAME,
        jobId: job.id,
        name: job.name,
        issues: parsed.error.issues,
      });
      return;
    }

    const message = parsed.data;
    switch (message.name) {
      case "request-due-feed-collections":
        await this.handleRequestDueFeedCollections();
        return;
      default:
        return assertNever(message.name);
    }
  }

  private async handleRequestDueFeedCollections(): Promise<void> {
    const requested = await this.requestDueFeedCollections.execute({ now: new Date() });
    this.logger.debug({ requested });
  }
}
