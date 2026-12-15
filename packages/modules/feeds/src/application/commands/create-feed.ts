import { err, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import {
  type FeedId,
  type FeedInterval,
  type RawSourceSettingsOf,
  SOURCE_SETTINGS_SCHEMAS,
  type SourceKey,
  type SourceSettingsOf,
} from "@job-manager/contracts/feeds";
import { Feed } from "../../domain/feed.aggregate.js";
import type { FeedRepository } from "../../domain/feed.repository.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { InvalidFeedSettingsError } from "../errors/invalid-feed-settings.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import type { SourceRegistry } from "../source-registry.js";

export type CreateFeedCommand<TSourceKey extends SourceKey = SourceKey> = {
  actor: Actor;
  sourceKey: TSourceKey;
  settings: RawSourceSettingsOf<TSourceKey>;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type CreateFeedResult = Result<
  FeedId,
  UnknownSourceError | InvalidFeedSettingsError | FeedAlreadyExistsError
>;

export class CreateFeedHandler implements CommandHandler<CreateFeedCommand, CreateFeedResult> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
  ) {}

  async execute<K extends SourceKey = SourceKey>(
    cmd: CreateFeedCommand<K>,
  ): Promise<CreateFeedResult> {
    const { actor, sourceKey, interval, active } = cmd;

    const source = this.sources.get(sourceKey);
    if (!source) return err(new UnknownSourceError());

    const settings = SOURCE_SETTINGS_SCHEMAS[sourceKey].settings.safeParse(cmd.settings);
    if (!settings.success) return err(new InvalidFeedSettingsError({ cause: settings.error }));

    const feed = Feed.create<K>({
      ownerId: actor.id,
      sourceKey,
      settings: settings.data as SourceSettingsOf<K>,
      interval,
      active,
    });

    try {
      await this.feeds.save(feed);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new FeedAlreadyExistsError());
      }
      throw e;
    }

    return ok(feed.id);
  }
}
