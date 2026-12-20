import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { desc, eq } from "drizzle-orm";
import type { QueryHandler } from "@job-manager/common";
import type { FeedDto } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { type Database, feeds } from "@job-manager/database";
import { toFeedDto } from "./to-feed-dto.js";

export type GetFeedListQuery = {
  ownerId: UserId;
};

export type GetFeedListResult = FeedDto[];

@Injectable()
export class GetFeedListHandler implements QueryHandler<GetFeedListQuery, GetFeedListResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId }: GetFeedListQuery): Promise<GetFeedListResult> {
    const rows = await this.db
      .select()
      .from(feeds)
      .where(eq(feeds.ownerId, ownerId))
      .orderBy(desc(feeds.createdAt), desc(feeds.id));

    return rows.map((row) => toFeedDto(row));
  }
}
