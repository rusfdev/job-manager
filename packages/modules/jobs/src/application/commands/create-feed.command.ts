import { err, ok, type Result } from "@job-manager/lib";
import { type Command, UniqueConstraintError } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { FeedId, SourceKey, SourceSettingsOf } from "@job-manager/contracts/jobs";
import { Feed } from "../../domain/feed/feed.aggregate.js";
import type { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import type { SourceRegistry } from "../source-registry.js";

export type CreateFeedCommandParams<K extends SourceKey = SourceKey> = {
  actor: Actor;
  sourceKey: K;
  settings: SourceSettingsOf<K>;
};

export type CreateFeedCommandResult = Result<FeedId, UnknownSourceError | FeedAlreadyExistsError>;

export class CreateFeedCommand implements Command<
  CreateFeedCommandParams,
  CreateFeedCommandResult
> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly sources: SourceRegistry,
  ) {}

  async execute<K extends SourceKey>(
    params: CreateFeedCommandParams<K>,
  ): Promise<CreateFeedCommandResult> {
    const source = this.sources.get(params.sourceKey);
    if (!source) return err(new UnknownSourceError());

    const feed = Feed.create({
      ownerId: params.actor.id,
      sourceKey: source.key,
      settings: params.settings,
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
