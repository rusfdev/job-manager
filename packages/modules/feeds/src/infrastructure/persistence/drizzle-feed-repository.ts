import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, lte } from "drizzle-orm";
import {
  AggregateVersion,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import {
  type Database,
  type SelectFeed,
  feeds,
  isUniqueConstraintError,
} from "@job-manager/database";
import type { FeedRepository } from "../../application/ports/feed-repository.js";
import { Feed } from "../../domain/feed.js";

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

  async findIdsDueForCollection(now: Date): Promise<FeedId[]> {
    const rows = await this.db
      .select({ id: feeds.id })
      .from(feeds)
      .where(and(eq(feeds.active, true), lte(feeds.nextCollectionAt, now)));

    return rows.map((row) => row.id);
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
      nextCollectionAt: snapshot.nextCollectionAt,
      version: AggregateVersion.decode(1),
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
        lastCollectedAt: snapshot.lastCollectedAt,
        nextCollectionAt: snapshot.nextCollectionAt,
        version: AggregateVersion.decode(snapshot.version + 1),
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
      nextCollectionAt: row.nextCollectionAt,
      version: row.version,
    });
  }
}
