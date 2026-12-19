import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@job-manager/platform";
import { RequestDueFeedCollectionsHandler } from "../core/index.js";
import { COLLECT_DUE_FEEDS_QUEUE_NAME } from "./collect-due-feeds-schedule.js";

const CONCURRENCY = 1;

@Processor(COLLECT_DUE_FEEDS_QUEUE_NAME, { concurrency: CONCURRENCY })
export class CollectDueFeedsProcessor extends WorkerHost {
  constructor(
    private readonly requestDueFeedCollections: RequestDueFeedCollectionsHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(): Promise<void> {
    const requested = await this.requestDueFeedCollections.execute({ now: new Date() });
    this.logger.debug({ requested });
  }
}
