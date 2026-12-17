import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedRepository } from "../../domain/feed.repository.js";
import type { SourceFailedError } from "../errors/source-failed.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import type { RejectedPost, SourcePost } from "../ports/source.port.js";
import type { SourceRegistry } from "../source-registry.js";

export type CollectFeedCommand = {
  feedId: FeedId;
  signal?: AbortSignal | undefined;
};

type CollectFeedError = SourceFailedError | UnknownSourceError;

type CollectedPosts = { posts: SourcePost[]; rejected: RejectedPost[] };

export type CollectFeedResult = Result<
  ({ skipped: false } & CollectedPosts) | { skipped: true },
  CollectFeedError
>;

export class CollectFeedHandler implements CommandHandler<CollectFeedCommand, CollectFeedResult> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
  ) {}

  async execute({ feedId, signal }: CollectFeedCommand): Promise<CollectFeedResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed) return ok({ skipped: true });

    const source = this.sources.get(feed.sourceKey);
    if (!source) {
      await this.recordCollection(feedId, new Date());
      return err(new UnknownSourceError());
    }

    let result: Result<CollectedPosts, SourceFailedError>;
    try {
      result = await source.collect(feed.settings, signal);
    } finally {
      await this.recordCollection(feedId, new Date());
    }

    if (!result.isOk) return result;

    return ok({ skipped: false, ...result.value });
  }

  private async recordCollection(feedId: FeedId, at: Date): Promise<void> {
    const feed = await this.feeds.findById(feedId);
    if (!feed) return;

    feed.recordCollection(at);
    await this.feeds.save(feed);
  }
}
