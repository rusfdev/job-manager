import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId } from "@job-manager/contracts/feeds";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FEED_REPOSITORY, type FeedRepository } from "../ports/feed-repository.js";

export type DeleteFeedCommand = {
  actor: Actor;
  feedId: FeedId;
};

export type DeleteFeedResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeleteFeedHandler implements CommandHandler<DeleteFeedCommand, DeleteFeedResult> {
  constructor(@Inject(FEED_REPOSITORY) private readonly feeds: FeedRepository) {}

  async execute(cmd: DeleteFeedCommand): Promise<DeleteFeedResult> {
    const feed = await this.feeds.findById(cmd.feedId);
    if (!feed || !feed.isOwnedBy(cmd.actor.id)) return err(new FeedNotFoundError());

    await this.feeds.delete(feed.id);

    return ok();
  }
}
