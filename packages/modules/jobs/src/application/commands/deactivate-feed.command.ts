import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contracts";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type DeactivateFeedCommandParams = {
  ownerId: UserId;
  feedId: FeedId;
};

export type DeactivateFeedCommandResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeactivateFeedCommand implements Command<
  DeactivateFeedCommandParams,
  DeactivateFeedCommandResult
> {
  constructor(private readonly feedRepository: FeedRepository) {}

  async execute({
    ownerId,
    feedId,
  }: DeactivateFeedCommandParams): Promise<DeactivateFeedCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(ownerId)) return err(new FeedNotFoundError());

    feed.deactivate();
    await this.feedRepository.save(feed);

    return ok();
  }
}
