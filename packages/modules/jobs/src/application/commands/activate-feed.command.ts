import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contracts";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type ActivateFeedCommandParams = {
  ownerId: UserId;
  feedId: FeedId;
};

export type ActivateFeedCommandResult = Result<void, FeedNotFoundError>;

@Injectable()
export class ActivateFeedCommand implements Command<
  ActivateFeedCommandParams,
  ActivateFeedCommandResult
> {
  constructor(private readonly feedRepository: FeedRepository) {}

  async execute({
    ownerId,
    feedId,
  }: ActivateFeedCommandParams): Promise<ActivateFeedCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(ownerId)) return err(new FeedNotFoundError());

    feed.activate();
    await this.feedRepository.save(feed);

    return ok();
  }
}
