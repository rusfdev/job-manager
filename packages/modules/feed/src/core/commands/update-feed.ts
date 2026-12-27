import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { isEmpty } from "lodash-es";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { Feed, FeedId, FeedInterval, SourceSettings, UserId } from "@job-manager/contract";
import {
  type Database,
  feeds,
  type InsertFeed,
  type SelectFeed,
  transaction,
} from "@job-manager/database";
import {
  type InvalidSourceSettingsError,
  scheduleNextCollection,
  toFeedSource,
} from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { toFeed } from "../mappers/feed-mapper.js";

export type UpdateFeedCommand = {
  ownerId: UserId;
  feedId: FeedId;
  settings?: SourceSettings | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type UpdateFeedResult = Result<Feed, FeedNotFoundError | InvalidSourceSettingsError>;

@Injectable()
export class UpdateFeedHandler implements CommandHandler<UpdateFeedCommand, UpdateFeedResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute(cmd: UpdateFeedCommand): Promise<UpdateFeedResult> {
    return await transaction(this.db, async (tx) => {
      const [feed] = await tx
        .select()
        .from(feeds)
        .where(and(eq(feeds.id, cmd.feedId), eq(feeds.ownerId, cmd.ownerId)))
        .for("update");
      if (!feed) return err(new FeedNotFoundError(cmd.feedId));

      const update = this.buildUpdate(feed, cmd);
      if (!update.isOk) return update;
      if (isEmpty(update.value)) return ok(toFeed(feed));

      const [updatedFeed] = await tx
        .update(feeds)
        .set(update.value)
        .where(eq(feeds.id, feed.id))
        .returning();

      return updatedFeed ? ok(toFeed(updatedFeed)) : err(new FeedNotFoundError(cmd.feedId));
    });
  }

  private buildUpdate(
    feed: SelectFeed,
    update: Pick<UpdateFeedCommand, "settings" | "interval" | "active">,
  ): Result<Partial<InsertFeed>, InvalidSourceSettingsError> {
    const result: Partial<InsertFeed> = {};

    if (update.settings) {
      const source = toFeedSource(feed.sourceKey, update.settings);
      if (!source.isOk) return source;
      result.settings = source.value.settings;
    }

    if (update.interval) {
      result.interval = update.interval;
      if (feed.lastCollectedAt) {
        result.nextCollectionAt = scheduleNextCollection(feed.lastCollectedAt, update.interval);
      }
    }

    if (update.active !== undefined) {
      result.active = update.active;
    }

    return ok(result);
  }
}
