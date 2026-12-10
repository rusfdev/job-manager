import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { Actor, FeedId } from "@job-manager/kernel";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type DeactivateFeedCommandParams = {
  actor: Actor;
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
    actor,
    feedId,
  }: DeactivateFeedCommandParams): Promise<DeactivateFeedCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    feed.deactivate();
    await this.feedRepository.save(feed);

    return ok();
  }
}
