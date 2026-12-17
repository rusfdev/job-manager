import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { HttpClient, HttpClientModule } from "@nestjs/http-client";
import { CollectFeedHandler } from "./application/commands/collect-feed.js";
import { CreateFeedHandler } from "./application/commands/create-feed.js";
import { DeleteFeedHandler } from "./application/commands/delete-feed.js";
import { RequestDueFeedCollectionsHandler } from "./application/commands/request-due-feed-collections.js";
import { RequestFeedCollectionHandler } from "./application/commands/request-feed-collection.js";
import { UpdateFeedHandler } from "./application/commands/update-feed.js";
import {
  FEED_COLLECTION_QUEUE,
  type FeedCollectionQueue,
} from "./application/ports/feed-collection-queue.js";
import { SourceRegistry } from "./application/source-registry.js";
import { FEED_REPOSITORY, type FeedRepository } from "./domain/feed.repository.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed.repository.js";
import {
  BullFeedCollectionQueue,
  BULL_FEED_COLLECTION_QUEUE_NAME,
} from "./infrastructure/queues/bull-feed-collection-queue.js";
import { DjinniSource } from "./infrastructure/sources/djinni/djinni-source.js";
import { RssConnector } from "./infrastructure/sources/rss/rss-connector.js";

@Module({
  imports: [
    HttpClientModule.register(),
    BullModule.registerQueue({ name: BULL_FEED_COLLECTION_QUEUE_NAME }),
  ],
  providers: [
    {
      provide: FEED_REPOSITORY,
      useClass: DrizzleFeedRepository,
    },
    {
      provide: FEED_COLLECTION_QUEUE,
      useClass: BullFeedCollectionQueue,
    },
    {
      provide: SourceRegistry,
      useFactory: (http: HttpClient) => {
        const registry = new SourceRegistry();
        registry.register(new DjinniSource(new RssConnector(http)));
        return registry;
      },
      inject: [HttpClient],
    },
    {
      provide: CreateFeedHandler,
      useFactory: (feeds: FeedRepository, sources: SourceRegistry) =>
        new CreateFeedHandler(feeds, sources),
      inject: [FEED_REPOSITORY, SourceRegistry],
    },
    {
      provide: UpdateFeedHandler,
      useFactory: (feeds: FeedRepository) => new UpdateFeedHandler(feeds),
      inject: [FEED_REPOSITORY],
    },
    {
      provide: DeleteFeedHandler,
      useFactory: (feeds: FeedRepository) => new DeleteFeedHandler(feeds),
      inject: [FEED_REPOSITORY],
    },
    {
      provide: RequestFeedCollectionHandler,
      useFactory: (feeds: FeedRepository, queue: FeedCollectionQueue) =>
        new RequestFeedCollectionHandler(feeds, queue),
      inject: [FEED_REPOSITORY, FEED_COLLECTION_QUEUE],
    },
    {
      provide: RequestDueFeedCollectionsHandler,
      useFactory: (feeds: FeedRepository, queue: FeedCollectionQueue) =>
        new RequestDueFeedCollectionsHandler(feeds, queue),
      inject: [FEED_REPOSITORY, FEED_COLLECTION_QUEUE],
    },
    {
      provide: CollectFeedHandler,
      useFactory: (feeds: FeedRepository, sources: SourceRegistry) =>
        new CollectFeedHandler(feeds, sources),
      inject: [FEED_REPOSITORY, SourceRegistry],
    },
  ],
  exports: [
    CreateFeedHandler,
    UpdateFeedHandler,
    DeleteFeedHandler,
    RequestFeedCollectionHandler,
    RequestDueFeedCollectionsHandler,
    CollectFeedHandler,
  ],
})
export class FeedsCoreModule {}
