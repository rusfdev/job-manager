import { Module, type Provider } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import type { Database } from "@job-manager/database";
import { CollectFeedHandler } from "./application/commands/collect-feed.js";
import { CreateFeedHandler } from "./application/commands/create-feed.js";
import { DeleteFeedHandler } from "./application/commands/delete-feed.js";
import { EnqueueDueFeedsHandler } from "./application/commands/enqueue-due-feeds.js";
import { RequestFeedCollectionHandler } from "./application/commands/request-feed-collection.js";
import { UpdateFeedHandler } from "./application/commands/update-feed.js";
import { DUE_FEED_IDS, type DueFeedIds } from "./application/ports/due-feed-ids.port.js";
import {
  FEED_COLLECTION_QUEUE,
  type FeedCollectionQueue,
} from "./application/ports/feed-collection-queue.port.js";
import { GetDueFeedIdsQuery } from "./application/queries/get-due-feed-ids.query.js";
import { SourceRegistry } from "./application/source-registry.js";
import { FEED_REPOSITORY, type FeedRepository } from "./domain/feed.repository.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed.repository.js";
import { FeedsQueueModule } from "./infrastructure/queue/feeds-queue.module.js";
import { SourcesModule } from "./infrastructure/sources/sources.module.js";

const COMMANDS: Provider[] = [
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
    provide: EnqueueDueFeedsHandler,
    useFactory: (dueFeedIds: DueFeedIds, queue: FeedCollectionQueue) =>
      new EnqueueDueFeedsHandler(dueFeedIds, queue),
    inject: [DUE_FEED_IDS, FEED_COLLECTION_QUEUE],
  },
  {
    provide: CollectFeedHandler,
    useFactory: (feeds: FeedRepository, sources: SourceRegistry) =>
      new CollectFeedHandler(feeds, sources),
    inject: [FEED_REPOSITORY, SourceRegistry],
  },
];

@Module({
  imports: [SourcesModule, FeedsQueueModule],
  providers: [
    ...COMMANDS,
    {
      provide: GetDueFeedIdsQuery,
      useFactory: (db: Database) => new GetDueFeedIdsQuery(db),
      inject: [getDrizzleToken()],
    },
    { provide: DUE_FEED_IDS, useExisting: GetDueFeedIdsQuery },
    { provide: FEED_REPOSITORY, useClass: DrizzleFeedRepository },
  ],
  exports: [...COMMANDS],
})
export class FeedsModule {}
