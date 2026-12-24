import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, lte } from "drizzle-orm";
import { OptimisticConcurrencyError } from "@job-manager/common";
import type { FeedId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import type { Feed } from "../domain/feed.js";
import { toFeedAggregate, toFeedRow } from "../mappers/feed-mapper.js";

@Injectable()
export class FeedRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: FeedId): Promise<Feed | null> {
    const [row] = await this.db.select().from(feeds).where(eq(feeds.id, id));
    return row ? toFeedAggregate(row) : null;
  }

  async save(feed: Feed): Promise<void> {
    if (feed.isNew) {
      await this.insert(feed);
    } else {
      await this.update(feed);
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
    await this.db.insert(feeds).values(toFeedRow(feed));
  }

  private async update(feed: Feed): Promise<void> {
    const [updated] = await this.db
      .update(feeds)
      .set(toFeedRow(feed))
      .where(and(eq(feeds.id, feed.id), eq(feeds.version, feed.version)))
      .returning({ version: feeds.version });

    if (!updated) {
      throw new OptimisticConcurrencyError(feed.id);
    }
  }
}
