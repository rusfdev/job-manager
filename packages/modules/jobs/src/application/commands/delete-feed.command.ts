import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contracts";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type DeleteFeedCommandParams = {
  ownerId: UserId;
  feedId: FeedId;
};

export type DeleteFeedCommandResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeleteFeedCommand implements Command<
  DeleteFeedCommandParams,
  DeleteFeedCommandResult
> {
  constructor(private readonly feedRepository: FeedRepository) {}

  async execute({ ownerId, feedId }: DeleteFeedCommandParams): Promise<DeleteFeedCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(ownerId)) return err(new FeedNotFoundError());

    await this.feedRepository.delete(feed);

    return ok();
  }
}
