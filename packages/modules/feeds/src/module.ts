import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { HttpClientModule } from "@nestjs/http-client";
import { JobsModule } from "@job-manager/jobs";
import { CollectFeedHandler } from "./application/commands/collect-feed.js";
import { CreateFeedHandler } from "./application/commands/create-feed.js";
import { DeleteFeedHandler } from "./application/commands/delete-feed.js";
import { RequestDueFeedCollectionsHandler } from "./application/commands/request-due-feed-collections.js";
import { RequestFeedCollectionHandler } from "./application/commands/request-feed-collection.js";
import { UpdateFeedHandler } from "./application/commands/update-feed.js";
import { FEED_QUEUE } from "./application/ports/feed-queue.js";
import { FEED_REPOSITORY } from "./application/ports/feed-repository.js";
import { SOURCES, type Source } from "./application/ports/source.js";
import { SourceRegistry } from "./application/source-registry.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed-repository.js";
import { BullmqFeedQueue, FEED_QUEUE_NAME } from "./infrastructure/queues/bullmq-feed-queue.js";
import { DjinniSource } from "./infrastructure/sources/djinni/djinni-source.js";
import { RssConnector } from "./infrastructure/sources/rss/rss-connector.js";

const COMMANDS = [
  CreateFeedHandler,
  UpdateFeedHandler,
  DeleteFeedHandler,
  RequestFeedCollectionHandler,
  RequestDueFeedCollectionsHandler,
  CollectFeedHandler,
];

@Module({
  imports: [
    HttpClientModule.register(),
    BullModule.registerQueue({ name: FEED_QUEUE_NAME }),
    JobsModule,
  ],
  providers: [
    { provide: FEED_REPOSITORY, useClass: DrizzleFeedRepository },
    { provide: FEED_QUEUE, useClass: BullmqFeedQueue },
    RssConnector,
    DjinniSource,
    {
      provide: SOURCES,
      useFactory: (djinni: DjinniSource): Source[] => [djinni],
      inject: [DjinniSource],
    },
    SourceRegistry,
    ...COMMANDS,
  ],
  exports: COMMANDS,
})
export class FeedsModule {}
