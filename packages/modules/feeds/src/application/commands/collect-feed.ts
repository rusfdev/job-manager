import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { ImportJobsHandler } from "@job-manager/jobs";
import type { SourceFailedError } from "../errors/source-failed-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FEED_REPOSITORY, type FeedRepository } from "../ports/feed-repository.js";
import type { RejectedPost, SourcePost } from "../ports/source.js";
import { SourceRegistry } from "../source-registry.js";

export type CollectFeedCommand = {
  feedId: FeedId;
  signal?: AbortSignal | undefined;
};

type CollectFeedError = SourceFailedError | UnknownSourceError;

type CollectedPosts = { posts: SourcePost[]; rejected: RejectedPost[] };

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
    @Inject(FEED_REPOSITORY) private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
    private readonly importJobs: ImportJobsHandler,
  ) {}

  async execute({ feedId, signal }: CollectFeedCommand): Promise<CollectFeedResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed) return ok({ skipped: true });

    const source = this.sources.get(feed.sourceKey);
    if (!source) {
      await this.recordCollection(feedId, new Date());
      return err(new UnknownSourceError());
    }

    let collected: Result<CollectFeedStats, SourceFailedError>;
    try {
      const result = await source.collect(feed.settings, signal);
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
    const imported = await this.importJobs.execute({ ownerId, posts });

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
