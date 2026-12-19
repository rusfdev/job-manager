import { Injectable } from "@nestjs/common";
import { err, generateId, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type {
  FeedId,
  FeedInterval,
  RawSourceSettingsOf,
  SourceKey,
} from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import type { InvalidFeedSettingsError } from "../domain/errors/invalid-feed-settings-error.js";
import { Feed } from "../domain/feed.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceRegistry } from "../sources/source-registry.js";

export type CreateFeedCommand<K extends SourceKey = SourceKey> = {
  ownerId: UserId;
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
    private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
  ) {}

  async execute<K extends SourceKey = SourceKey>(
    cmd: CreateFeedCommand<K>,
  ): Promise<CreateFeedResult> {
    const { ownerId, ...rest } = cmd;

    const source = this.sources.get(rest.sourceKey);
    if (!source) return err(new UnknownSourceError());

    const created = Feed.create<K>({
      ...rest,
      id: generateId(),
      ownerId,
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
