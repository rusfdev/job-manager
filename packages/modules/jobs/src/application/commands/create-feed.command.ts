import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/utils";
import {
  type Command,
  type Actor,
  type FeedId,
  type SourceKey,
  UniqueConstraintError,
} from "@job-manager/kernel";
import type { InvalidFeedSettingsError } from "../../domain/feed/errors/invalid-feed-settings.error.js";
import { FeedSettings } from "../../domain/feed/feed-settings.js";
import { Feed } from "../../domain/feed/feed.aggregate.js";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import { SourceRegistry } from "../source.registry.js";

export type CreateFeedCommandParams = {
  actor: Actor;
  sourceKey: SourceKey;
  keywords: string[];
  excludeKeywords: string[];
};

export type CreateFeedCommandResult = Result<
  FeedId,
  UnknownSourceError | InvalidFeedSettingsError | FeedAlreadyExistsError
>;

@Injectable()
export class CreateFeedCommand implements Command<
  CreateFeedCommandParams,
  CreateFeedCommandResult
> {
  constructor(
    private readonly feedRepository: FeedRepository,
    private readonly sourceRegistry: SourceRegistry,
  ) {}

  async execute(params: CreateFeedCommandParams): Promise<CreateFeedCommandResult> {
    const source = this.sourceRegistry.get(params.sourceKey);
    if (!source) return err(new UnknownSourceError());

    const settings = FeedSettings.create({
      keywords: params.keywords,
      excludeKeywords: params.excludeKeywords,
    });
    if (!settings.isOk) return settings;

    const feed = Feed.create({
      ownerId: params.actor.id,
      sourceKey: source.key,
      settings: settings.value,
    });

    try {
      await this.feedRepository.save(feed);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new FeedAlreadyExistsError());
      }
      throw e;
    }

    return ok(feed.id);
  }
}
