import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import {
  type FeedId,
  type FeedInterval,
  type RawSourceSettings,
  SOURCE_SETTINGS_SCHEMAS,
} from "@job-manager/contracts/feeds";
import type { FeedRepository } from "../../domain/feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { InvalidFeedSettingsError } from "../errors/invalid-feed-settings.error.js";

export type UpdateFeedCommand = {
  actor: Actor;
  feedId: FeedId;
  settings?: RawSourceSettings | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type UpdateFeedResult = Result<void, FeedNotFoundError | InvalidFeedSettingsError>;

export class UpdateFeedHandler implements CommandHandler<UpdateFeedCommand, UpdateFeedResult> {
  constructor(private readonly feeds: FeedRepository) {}

  async execute(cmd: UpdateFeedCommand): Promise<UpdateFeedResult> {
    const { actor, feedId, settings, ...changes } = cmd;

    const feed = await this.feeds.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());

    if (settings) {
      const parsed = SOURCE_SETTINGS_SCHEMAS[feed.sourceKey].settings.safeParse(settings);
      if (!parsed.success) return err(new InvalidFeedSettingsError({ cause: parsed.error }));
      feed.update({ settings: parsed.data });
    }

    feed.update(changes);

    await this.feeds.save(feed);

    return ok();
  }
}
