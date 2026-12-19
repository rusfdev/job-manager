import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { FeedsCoreModule } from "../core/index.js";
import { CollectDueFeedsProcessor } from "./collect-due-feeds-processor.js";
import {
  COLLECT_DUE_FEEDS_QUEUE_NAME,
  CollectDueFeedsSchedule,
} from "./collect-due-feeds-schedule.js";
import { CollectFeedProcessor } from "./collect-feed-processor.js";

@Module({
  imports: [FeedsCoreModule, BullModule.registerQueue({ name: COLLECT_DUE_FEEDS_QUEUE_NAME })],
  providers: [CollectDueFeedsSchedule, CollectFeedProcessor, CollectDueFeedsProcessor],
})
export class FeedsWorkerModule {}
