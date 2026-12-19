import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { FeedId, FeedInterval, RawSourceSettings } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import type { InvalidFeedSettingsError } from "../domain/errors/invalid-feed-settings-error.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists-error.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";

export type UpdateFeedCommand = {
  ownerId: UserId;
  feedId: FeedId;
  settings?: RawSourceSettings | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type UpdateFeedResult = Result<
  void,
  FeedNotFoundError | InvalidFeedSettingsError | FeedAlreadyExistsError
>;

@Injectable()
export class UpdateFeedHandler implements CommandHandler<UpdateFeedCommand, UpdateFeedResult> {
  constructor(private readonly feeds: FeedRepository) {}

  async execute(cmd: UpdateFeedCommand): Promise<UpdateFeedResult> {
    const { ownerId, feedId, ...rest } = cmd;

    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(ownerId)) return err(new FeedNotFoundError());

    const updated = feed.update(rest);
    if (!updated.isOk) return updated;

    try {
      await this.feeds.save(feed);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new FeedAlreadyExistsError());
      }
      throw e;
    }

    return ok();
  }
}
