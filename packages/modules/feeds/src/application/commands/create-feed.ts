import { Inject, Injectable } from "@nestjs/common";
import { err, generateId, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type {
  FeedId,
  FeedInterval,
  RawSourceSettingsOf,
  SourceKey,
} from "@job-manager/contracts/feeds";
import type { InvalidFeedSettingsError } from "../../domain/errors/invalid-feed-settings-error.js";
import { Feed } from "../../domain/feed.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FEED_REPOSITORY, type FeedRepository } from "../ports/feed-repository.js";
import { SourceRegistry } from "../source-registry.js";

export type CreateFeedCommand<K extends SourceKey = SourceKey> = {
  actor: Actor;
  sourceKey: K;
  settings: RawSourceSettingsOf<K>;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type CreateFeedResult = Result<
  FeedId,
  UnknownSourceError | InvalidFeedSettingsError | FeedAlreadyExistsError
>;

@Injectable()
export class CreateFeedHandler implements CommandHandler<CreateFeedCommand, CreateFeedResult> {
  constructor(
    @Inject(FEED_REPOSITORY) private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
  ) {}

  async execute<K extends SourceKey = SourceKey>(
    cmd: CreateFeedCommand<K>,
  ): Promise<CreateFeedResult> {
    const { actor, ...rest } = cmd;

    const source = this.sources.get(rest.sourceKey);
    if (!source) return err(new UnknownSourceError());

    const created = Feed.create<K>({
      ...rest,
      id: generateId(),
      ownerId: actor.id,
      now: new Date(),
    });
    if (!created.isOk) return created;

    try {
      await this.feeds.save(created.value);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new FeedAlreadyExistsError());
      }
      throw e;
    }

    return ok(created.value.id);
  }
}
