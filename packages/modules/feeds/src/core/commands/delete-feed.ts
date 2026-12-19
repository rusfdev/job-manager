import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";

export type DeleteFeedCommand = {
  ownerId: UserId;
  feedId: FeedId;
};

export type DeleteFeedResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeleteFeedHandler implements CommandHandler<DeleteFeedCommand, DeleteFeedResult> {
  constructor(private readonly feeds: FeedRepository) {}

  async execute(cmd: DeleteFeedCommand): Promise<DeleteFeedResult> {
    const feed = await this.feeds.findById(cmd.feedId);
    if (!feed || !feed.isOwnedBy(cmd.ownerId)) return err(new FeedNotFoundError());

    await this.feeds.delete(feed.id);

    return ok();
  }
}
