import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId } from "@job-manager/contracts/feeds";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FEED_QUEUE, type FeedQueue } from "../ports/feed-queue.js";
import { FEED_REPOSITORY, type FeedRepository } from "../ports/feed-repository.js";

export type RequestFeedCollectionCommand = {
  actor: Actor;
  feedId: FeedId;
};

export type RequestFeedCollectionResult = Result<void, FeedNotFoundError>;

@Injectable()
export class RequestFeedCollectionHandler implements CommandHandler<
  RequestFeedCollectionCommand,
  RequestFeedCollectionResult
> {
  constructor(
    @Inject(FEED_REPOSITORY) private readonly feeds: FeedRepository,
    @Inject(FEED_QUEUE) private readonly queue: FeedQueue,
  ) {}

  async execute({
    actor,
    feedId,
  }: RequestFeedCollectionCommand): Promise<RequestFeedCollectionResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    await this.queue.add({ name: "collect-feed", data: { feedId: feed.id } });

    return ok();
  }
}
