import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contracts";
import type { InvalidFeedSettingsError } from "../../domain/feed/errors/invalid-feed-settings.error.js";
import { FeedSettings } from "../../domain/feed/feed-settings.js";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type UpdateFeedCommandParams = {
  ownerId: UserId;
  feedId: FeedId;
  keywords: string[];
  excludeKeywords: string[];
};

export type UpdateFeedCommandResult = Result<void, FeedNotFoundError | InvalidFeedSettingsError>;

@Injectable()
export class UpdateFeedCommand implements Command<
  UpdateFeedCommandParams,
  UpdateFeedCommandResult
> {
  constructor(private readonly feedRepository: FeedRepository) {}

  async execute(params: UpdateFeedCommandParams): Promise<UpdateFeedCommandResult> {
    const feed = await this.feedRepository.findById(params.feedId);
    if (!feed || !feed.isOwnedBy(params.ownerId)) return err(new FeedNotFoundError());
    const settings = FeedSettings.create({
      keywords: params.keywords,
      excludeKeywords: params.excludeKeywords,
    });
    if (!settings.isOk) return settings;
    feed.changeSettings(settings.value);
    await this.feedRepository.save(feed);
    return ok();
  }
}
