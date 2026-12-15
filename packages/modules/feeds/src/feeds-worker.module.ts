import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { FeedsModule } from "./feeds.module.js";
import { FEEDS_TICK_QUEUE } from "./infrastructure/queue/feed-queues.js";
import { CollectFeedProcessor } from "./presentation/worker/collect-feed.processor.js";
import { FeedsTickProcessor } from "./presentation/worker/feeds-tick.processor.js";
import { FeedsTickScheduler } from "./presentation/worker/feeds-tick.scheduler.js";
import { FeedsWorkerConfigurableModule } from "./presentation/worker/feeds-worker.options.js";

export type { FeedsWorkerModuleOptions } from "./presentation/worker/feeds-worker.options.js";

@Module({
  imports: [FeedsModule, BullModule.registerQueue({ name: FEEDS_TICK_QUEUE })],
  providers: [CollectFeedProcessor, FeedsTickProcessor, FeedsTickScheduler],
})
export class FeedsWorkerModule extends FeedsWorkerConfigurableModule {}
