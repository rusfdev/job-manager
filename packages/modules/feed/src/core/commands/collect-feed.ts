import { Injectable } from "@nestjs/common";
import { ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contract";
import { ImportVacanciesHandler } from "@job-manager/vacancy";
import type { SourceFailedError } from "../errors/source-failed-error.js";
import type { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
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
  duplicates: number;
  rejected: number;
};

export type CollectFeedResult = Result<
  ({ skipped: false } & CollectFeedStats) | { skipped: true },
  CollectFeedError
>;

@Injectable()
export class CollectFeedHandler implements CommandHandler<CollectFeedCommand, CollectFeedResult> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly sources: SourceCollectorRegistry,
    private readonly importVacancies: ImportVacanciesHandler,
  ) {}

  async execute({ feedId, signal }: CollectFeedCommand): Promise<CollectFeedResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed) return ok({ skipped: true });

    let collected: Result<CollectFeedStats, CollectFeedError>;
    try {
      const result = await this.sources.collect(feed.source, signal);
      collected = result.isOk ? ok(await this.importPosts(feed.ownerId, result.value)) : result;
    } finally {
      await this.recordCollection(feedId, new Date());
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
      duplicates: imported.duplicates,
      rejected: rejected.length + imported.rejected,
    };
  }

  private async recordCollection(feedId: FeedId, at: Date): Promise<void> {
    const feed = await this.feeds.findById(feedId);
    if (!feed) return;

    feed.recordCollection(at);
    await this.feeds.save(feed);
  }
}
