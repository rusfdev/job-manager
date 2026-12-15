import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, sql } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import {
  type Database,
  type SelectFeed,
  feeds,
  isUniqueConstraintError,
} from "@job-manager/database";
import { Feed } from "../../domain/feed.aggregate.js";
import type { FeedRepository } from "../../domain/feed.repository.js";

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

  async delete(id: FeedId): Promise<void> {
    await this.db.delete(feeds).where(eq(feeds.id, id));
  }

  async recordCollection(id: FeedId, at: Date): Promise<void> {
    await this.db
      .update(feeds)
      .set({ lastCollectedAt: at, updatedAt: sql`${feeds.updatedAt}` })
      .where(eq(feeds.id, id));
  }

  private async insert(feed: Feed): Promise<void> {
    const snapshot = feed.toSnapshot();
    await this.db.insert(feeds).values({
      id: snapshot.id,
      ownerId: snapshot.ownerId,
      sourceKey: snapshot.sourceKey,
      settings: snapshot.settings,
      interval: snapshot.interval,
      active: snapshot.active,
      lastCollectedAt: snapshot.lastCollectedAt,
      version: 1,
    });
  }

  private async update(feed: Feed): Promise<void> {
    const snapshot = feed.toSnapshot();
    const [updated] = await this.db
      .update(feeds)
      .set({
        settings: snapshot.settings,
        interval: snapshot.interval,
        active: snapshot.active,
        version: snapshot.version + 1,
      })
      .where(and(eq(feeds.id, snapshot.id), eq(feeds.version, snapshot.version)))
      .returning({ version: feeds.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toDomain(row: SelectFeed): Feed {
    return Feed.restore({
      id: row.id,
      ownerId: row.ownerId,
      sourceKey: row.sourceKey,
      settings: row.settings,
      interval: row.interval,
      active: row.active,
      lastCollectedAt: row.lastCollectedAt,
      version: row.version,
    });
  }
}
