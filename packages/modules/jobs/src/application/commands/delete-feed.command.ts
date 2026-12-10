import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { Actor, FeedId } from "@job-manager/kernel";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type DeleteFeedCommandParams = {
  actor: Actor;
  feedId: FeedId;
};

export type DeleteFeedCommandResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeleteFeedCommand implements Command<
  DeleteFeedCommandParams,
  DeleteFeedCommandResult
> {
  constructor(private readonly feedRepository: FeedRepository) {}

  async execute({ actor, feedId }: DeleteFeedCommandParams): Promise<DeleteFeedCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    await this.feedRepository.delete(feed);

    return ok();
  }
}
