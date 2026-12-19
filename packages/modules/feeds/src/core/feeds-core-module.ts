import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { HttpClientModule } from "@nestjs/http-client";
import { JobsModule } from "@job-manager/jobs";
import { CollectFeedHandler } from "./commands/collect-feed.js";
import { CreateFeedHandler } from "./commands/create-feed.js";
import { DeleteFeedHandler } from "./commands/delete-feed.js";
import { RequestDueFeedCollectionsHandler } from "./commands/request-due-feed-collections.js";
import { RequestFeedCollectionHandler } from "./commands/request-feed-collection.js";
import { UpdateFeedHandler } from "./commands/update-feed.js";
import { COLLECT_FEED_QUEUE_NAME, CollectFeedQueue } from "./queues/collect-feed-queue.js";
import { FeedRepository } from "./repositories/feed-repository.js";
import { DjinniSource } from "./sources/djinni-source.js";
import { RssConnector } from "./sources/rss-connector.js";
import { SourceRegistry } from "./sources/source-registry.js";

const COMMANDS = [
  CreateFeedHandler,
  UpdateFeedHandler,
  DeleteFeedHandler,
  RequestFeedCollectionHandler,
  RequestDueFeedCollectionsHandler,
  CollectFeedHandler,
];

const SOURCES = [DjinniSource];

@Module({
  imports: [
    HttpClientModule.register(),
    BullModule.registerQueue({ name: COLLECT_FEED_QUEUE_NAME }),
    JobsModule,
  ],
  providers: [
    FeedRepository,
    CollectFeedQueue,
    SourceRegistry,
    RssConnector,
    ...SOURCES,
    ...COMMANDS,
  ],
  exports: COMMANDS,
})
export class FeedsCoreModule {}
