import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contract";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";

export type RequestFeedCollectionCommand = {
  ownerId: UserId;
  feedId: FeedId;
};

export type RequestFeedCollectionResult = Result<void, FeedNotFoundError>;

@Injectable()
export class RequestFeedCollectionHandler implements CommandHandler<
  RequestFeedCollectionCommand,
  RequestFeedCollectionResult
> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly queue: CollectFeedQueue,
  ) {}

  async execute({
    ownerId,
    feedId,
  }: RequestFeedCollectionCommand): Promise<RequestFeedCollectionResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(ownerId)) return err(new FeedNotFoundError(feedId));

    await this.queue.add({ feedId: feed.id });

    return ok();
  }
}
