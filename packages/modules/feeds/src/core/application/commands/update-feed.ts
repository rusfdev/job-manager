import { err, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId, FeedInterval, RawSourceSettings } from "@job-manager/contracts/feeds";
import type { InvalidFeedSettingsError } from "../../domain/errors/invalid-feed-settings.error.js";
import type { FeedRepository } from "../../domain/feed.repository.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";

export type UpdateFeedCommand = {
  actor: Actor;
  feedId: FeedId;
  settings?: RawSourceSettings | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type UpdateFeedResult = Result<
  void,
  FeedNotFoundError | InvalidFeedSettingsError | FeedAlreadyExistsError
>;

export class UpdateFeedHandler implements CommandHandler<UpdateFeedCommand, UpdateFeedResult> {
  constructor(private readonly feeds: FeedRepository) {}

  async execute(cmd: UpdateFeedCommand): Promise<UpdateFeedResult> {
    const { actor, feedId, ...rest } = cmd;

    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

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
