import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import {
  BullmqFeedScheduler,
  FEED_SCHEDULER_QUEUE_NAME,
} from "./infrastructure/queues/bullmq-feed-scheduler.js";
import { FeedsModule } from "./module.js";
import { FeedProcessor } from "./presentation/processors/feed-processor.js";
import { FeedSchedulerProcessor } from "./presentation/processors/feed-scheduler-processor.js";

@Module({
  imports: [FeedsModule, BullModule.registerQueue({ name: FEED_SCHEDULER_QUEUE_NAME })],
  providers: [BullmqFeedScheduler, FeedProcessor, FeedSchedulerProcessor],
})
export class FeedsWorkerModule {}
