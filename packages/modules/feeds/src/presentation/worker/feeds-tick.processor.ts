import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@job-manager/platform";
import { EnqueueDueFeedsHandler } from "../../application/commands/enqueue-due-feeds.js";
import { FEEDS_TICK_QUEUE } from "../../infrastructure/queue/feed-queues.js";

@Processor(FEEDS_TICK_QUEUE)
export class FeedsTickProcessor extends WorkerHost {
  constructor(
    private readonly enqueueDueFeeds: EnqueueDueFeedsHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(): Promise<void> {
    const count = await this.enqueueDueFeeds.execute({ now: new Date() });
    this.logger.debug(`Enqueued ${count} due feeds`);
  }
}
