import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
import {
  type Database,
  type InsertFeed,
  feeds,
  isUniqueConstraintError,
} from "@job-manager/database";
import type { Feed } from "../../domain/feed/feed.aggregate.js";
import type { FeedRepository } from "../../domain/feed/feed.repository.js";

@Injectable()
export class DrizzleFeedRepository implements FeedRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async save(feed: Feed): Promise<void> {
    try {
      if (feed.isNew) {
        await this.insert(feed);
      } else {
        await this.update(feed);
      }
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new UniqueConstraintError({ cause: error });
      }
      throw error;
    }
  }

  private async insert(feed: Feed): Promise<void> {
    await this.db.insert(feeds).values(this.toInsert(feed));
  }

  private async update(feed: Feed): Promise<void> {
    const [updated] = await this.db
      .update(feeds)
      .set({
        settings: feed.settings,
        active: feed.active,
        version: feed.version + 1,
      })
      .where(and(eq(feeds.id, feed.id), eq(feeds.version, feed.version)))
      .returning({ version: feeds.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toInsert(feed: Feed): InsertFeed {
    return {
      id: feed.id,
      ownerId: feed.ownerId,
      sourceKey: feed.sourceKey,
      settings: feed.settings,
      active: feed.active,
      version: 1,
    };
  }
}
