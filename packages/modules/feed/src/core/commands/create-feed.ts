import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { generateId } from "@job-manager/lib/id";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import {
  DEFAULT_FEED_INTERVAL,
  type Feed,
  type FeedInterval,
  type SourceKey,
  type SourceSettings,
  type UserId,
} from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { type InvalidSourceSettingsError, toFeedSource } from "../domain/feed.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { toFeed } from "../mappers/feed-mapper.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";

export type CreateFeedCommand = {
  ownerId: UserId;
  sourceKey: SourceKey;
  settings: SourceSettings;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type CreateFeedResult = Result<Feed, UnknownSourceError | InvalidSourceSettingsError>;

@Injectable()
export class CreateFeedHandler implements CommandHandler<CreateFeedCommand, CreateFeedResult> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly sources: SourceCollectorRegistry,
  ) {}

  async execute(cmd: CreateFeedCommand): Promise<CreateFeedResult> {
    if (!this.sources.get(cmd.sourceKey)) return err(new UnknownSourceError(cmd.sourceKey));

    const source = toFeedSource(cmd.sourceKey, cmd.settings);
    if (!source.isOk) return source;

    const [row] = await this.db
      .insert(feeds)
      .values({
        id: generateId(),
        ownerId: cmd.ownerId,
        sourceKey: source.value.key,
        settings: source.value.settings,
        interval: cmd.interval ?? DEFAULT_FEED_INTERVAL,
        active: cmd.active ?? true,
        nextCollectionAt: new Date(),
      })
      .returning();
    if (!row) throw new Error("The inserted feed was not returned");

    return ok(toFeed(row));
  }
}
