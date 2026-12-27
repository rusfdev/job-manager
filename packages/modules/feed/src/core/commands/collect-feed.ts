import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import { ok, type Result, unwrap } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { ImportVacanciesHandler } from "@job-manager/vacancy";
import { scheduleNextCollection, toFeedSource } from "../domain/feed.js";
import type { SourceFailedError } from "../errors/source-failed-error.js";
import type { UnknownSourceError } from "../errors/unknown-source-error.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import type { CollectedPosts } from "../sources/source-collector.js";

export type CollectFeedCommand = {
  feedId: FeedId;
  signal?: AbortSignal | undefined;
};

type CollectFeedError = SourceFailedError | UnknownSourceError;

type CollectFeedStats = {
  found: number;
  created: number;
  rejected: number;
};

export type CollectFeedResult = Result<
  ({ skipped: false } & CollectFeedStats) | { skipped: true },
  CollectFeedError
>;

@Injectable()
export class CollectFeedHandler implements CommandHandler<CollectFeedCommand, CollectFeedResult> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly sources: SourceCollectorRegistry,
    private readonly importVacancies: ImportVacanciesHandler,
  ) {}

  async execute(cmd: CollectFeedCommand): Promise<CollectFeedResult> {
    const [feed] = await this.db.select().from(feeds).where(eq(feeds.id, cmd.feedId));
    if (!feed) return ok({ skipped: true });

    const source = unwrap(toFeedSource(feed.sourceKey, feed.settings));

    let collected: Result<CollectFeedStats, CollectFeedError>;
    try {
      const result = await this.sources.collect(source, cmd.signal);
      collected = result.isOk ? ok(await this.importPosts(feed.ownerId, result.value)) : result;
    } finally {
      await this.recordCollection(cmd.feedId, new Date());
    }

    if (!collected.isOk) return collected;

    return ok({ skipped: false, ...collected.value });
  }

  private async importPosts(
    ownerId: UserId,
    { posts, rejected }: CollectedPosts,
  ): Promise<CollectFeedStats> {
    const imported = await this.importVacancies.execute({ ownerId, posts });

    return {
      found: posts.length,
      created: imported.created,
      rejected: rejected.length + imported.rejected,
    };
  }

  private async recordCollection(feedId: FeedId, collectedAt: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [feed] = await tx
        .select({ interval: feeds.interval })
        .from(feeds)
        .where(eq(feeds.id, feedId))
        .for("update");
      if (!feed) return;

      await tx
        .update(feeds)
        .set({
          lastCollectedAt: collectedAt,
          nextCollectionAt: scheduleNextCollection(collectedAt, feed.interval),
        })
        .where(eq(feeds.id, feedId));
    });
  }
}
