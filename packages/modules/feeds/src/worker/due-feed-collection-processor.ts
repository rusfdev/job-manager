import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@job-manager/platform";
import { RequestDueFeedCollectionsHandler } from "../core/index.js";
import { DUE_FEED_COLLECTION_QUEUE_NAME } from "./due-feed-collection-scheduler.js";

@Processor(DUE_FEED_COLLECTION_QUEUE_NAME)
export class DueFeedCollectionProcessor extends WorkerHost {
  constructor(
    private readonly requestDueFeedCollections: RequestDueFeedCollectionsHandler,
    private readonly logger: Logger,
  ) {
    super();
  }

  async process(): Promise<void> {
    const count = await this.requestDueFeedCollections.execute({ now: new Date() });
    this.logger.debug(`Requested collection of ${count} due feeds`);
  }
}
