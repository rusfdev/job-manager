import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { desc, eq } from "drizzle-orm";
import type { QueryHandler } from "@job-manager/common";
import type { UserId } from "@job-manager/kernel";
import type { FeedDto } from "@job-manager/contracts";
import { type Database, feeds } from "@job-manager/database";

export type GetFeedListQueryParams = {
  ownerId: UserId;
};

export type GetFeedListQueryResult = FeedDto[];

@Injectable()
export class GetFeedListQuery implements QueryHandler<
  GetFeedListQueryParams,
  GetFeedListQueryResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId }: GetFeedListQueryParams): Promise<GetFeedListQueryResult> {
    const records = await this.db
      .select()
      .from(feeds)
      .where(eq(feeds.ownerId, ownerId))
      .orderBy(desc(feeds.createdAt), desc(feeds.id));

    return records.map((record): FeedDto => ({
      id: record.id,
      sourceKey: record.sourceKey,
      keywords: record.keywords,
      excludeKeywords: record.excludeKeywords,
      active: record.active,
      createdAt: record.createdAt.toISOString(),
    }));
  }
}
