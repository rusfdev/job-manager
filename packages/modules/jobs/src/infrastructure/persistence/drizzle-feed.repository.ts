import { createHash } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { unwrap } from "@job-manager/utils";
import {
  type FeedId,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/kernel";
import {
  type Database,
  type SelectFeed,
  feeds,
  isUniqueConstraintError,
} from "@job-manager/database";
import { FeedSettings } from "../../domain/feed/feed-settings.js";
import { Feed } from "../../domain/feed/feed.aggregate.js";
import { FeedRepository } from "../../domain/feed/feed.repository.js";

@Injectable()
export class DrizzleFeedRepository implements FeedRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: FeedId): Promise<Feed | null> {
    const [row] = await this.db.select().from(feeds).where(eq(feeds.id, id));
    return row ? this.toDomain(row) : null;
  }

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

  async delete(feed: Feed): Promise<void> {
    await this.db.delete(feeds).where(eq(feeds.id, feed.id));
  }

  private async insert(feed: Feed): Promise<void> {
    await this.db.insert(feeds).values({
      id: feed.id,
      ownerId: feed.ownerId,
      sourceKey: feed.sourceKey,
      keywords: feed.settings.keywords,
      excludeKeywords: feed.settings.excludeKeywords,
      settingsHash: this.hashSettings(feed.settings),
      active: feed.active,
      version: 1,
    });
  }

  private async update(feed: Feed): Promise<void> {
    const [updated] = await this.db
      .update(feeds)
      .set({
        keywords: feed.settings.keywords,
        excludeKeywords: feed.settings.excludeKeywords,
        settingsHash: this.hashSettings(feed.settings),
        active: feed.active,
        version: feed.version + 1,
      })
      .where(and(eq(feeds.id, feed.id), eq(feeds.version, feed.version)))
      .returning({ version: feeds.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private hashSettings(settings: FeedSettings): string {
    return createHash("sha256")
      .update(JSON.stringify([settings.keywords, settings.excludeKeywords]))
      .digest("hex");
  }

  private toDomain(row: SelectFeed): Feed {
    return Feed.restore({
      id: row.id,
      ownerId: row.ownerId,
      sourceKey: row.sourceKey,
      settings: unwrap(
        FeedSettings.create({ keywords: row.keywords, excludeKeywords: row.excludeKeywords }),
      ),
      active: row.active,
      version: row.version,
    });
  }
}
