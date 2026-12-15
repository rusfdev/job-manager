import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { FEED_COLLECTION_QUEUE } from "../../application/ports/feed-collection-queue.port.js";
import { BullMqFeedCollectionQueue } from "./bullmq-feed-collection-queue.js";
import { FEEDS_COLLECT_QUEUE } from "./feed-queues.js";

@Module({
  imports: [BullModule.registerQueue({ name: FEEDS_COLLECT_QUEUE })],
  providers: [{ provide: FEED_COLLECTION_QUEUE, useClass: BullMqFeedCollectionQueue }],
  exports: [FEED_COLLECTION_QUEUE],
})
export class FeedsQueueModule {}
