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
import { GetFeedListHandler } from "./queries/get-feed-list.js";
import { GetFeedHandler } from "./queries/get-feed.js";
import { COLLECT_FEED_QUEUE_NAME, CollectFeedQueue } from "./queues/collect-feed-queue.js";
import { FeedRepository } from "./repositories/feed-repository.js";
import { DjinniCollector } from "./sources/djinni/djinni-collector.js";
import { RssConnector } from "./sources/rss/rss-connector.js";
import { SourceCollectorRegistry } from "./sources/source-collector-registry.js";

const COMMANDS = [
  CreateFeedHandler,
  UpdateFeedHandler,
  DeleteFeedHandler,
  RequestFeedCollectionHandler,
  RequestDueFeedCollectionsHandler,
  CollectFeedHandler,
];

const QUERIES = [GetFeedHandler, GetFeedListHandler];

const COLLECTORS = [DjinniCollector];

@Module({
  imports: [
    HttpClientModule.register(),
    BullModule.registerQueue({ name: COLLECT_FEED_QUEUE_NAME }),
    JobsModule,
  ],
  providers: [
    FeedRepository,
    CollectFeedQueue,
    SourceCollectorRegistry,
    RssConnector,
    ...COLLECTORS,
    ...COMMANDS,
    ...QUERIES,
  ],
  exports: [...COMMANDS, ...QUERIES],
})
export class FeedsCoreModule {}
