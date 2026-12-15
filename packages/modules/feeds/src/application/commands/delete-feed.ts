import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedRepository } from "../../domain/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type DeleteFeedCommand = {
  actor: Actor;
  feedId: FeedId;
};

export type DeleteFeedResult = Result<void, FeedNotFoundError>;

export class DeleteFeedHandler implements CommandHandler<DeleteFeedCommand, DeleteFeedResult> {
  constructor(private readonly feeds: FeedRepository) {}

  async execute({ actor, feedId }: DeleteFeedCommand): Promise<DeleteFeedResult> {
    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    await this.feeds.delete(feed.id);

    return ok();
  }
}
