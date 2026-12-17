import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedRepository } from "../../domain/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import type { FeedCollectionQueue } from "../ports/feed-collection-queue.js";

export type RequestFeedCollectionCommand = {
  actor: Actor;
  feedId: FeedId;
};

export type RequestFeedCollectionResult = Result<void, FeedNotFoundError>;

export class RequestFeedCollectionHandler implements CommandHandler<
  RequestFeedCollectionCommand,
  RequestFeedCollectionResult
> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly queue: FeedCollectionQueue,
  ) {}

  async execute({
    actor,
    feedId,
  }: RequestFeedCollectionCommand): Promise<RequestFeedCollectionResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    await this.queue.add({ feedId: feed.id });

    return ok();
  }
}
