import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { FeedsCoreModule } from "../core/index.js";
import { DueFeedCollectionProcessor } from "./due-feed-collection-processor.js";
import {
  DUE_FEED_COLLECTION_QUEUE_NAME,
  DueFeedCollectionScheduler,
} from "./due-feed-collection-scheduler.js";
import { FeedCollectionProcessor } from "./feed-collection-processor.js";
import { ConfigurableModuleClass } from "./feeds-worker.module-definition.js";

@Module({
  imports: [FeedsCoreModule, BullModule.registerQueue({ name: DUE_FEED_COLLECTION_QUEUE_NAME })],
  providers: [FeedCollectionProcessor, DueFeedCollectionProcessor, DueFeedCollectionScheduler],
})
export class FeedsWorkerModule extends ConfigurableModuleClass {}
