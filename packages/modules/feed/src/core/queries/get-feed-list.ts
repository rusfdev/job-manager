import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, desc, eq, lt } from "drizzle-orm";
import { type QueryHandler, toPage } from "@job-manager/common";
import {
  DEFAULT_PAGINATION_LIMIT,
  type FeedId,
  FeedList,
  type PaginationLimit,
  type UserId,
} from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { toFeedResponse } from "../mappers/feed-mapper.js";

export type GetFeedListQuery = {
  ownerId: UserId;
  cursor?: FeedId | undefined;
  limit?: PaginationLimit | undefined;
  active?: boolean | undefined;
};

@Injectable()
export class GetFeedListHandler implements QueryHandler<GetFeedListQuery, FeedList> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({
    ownerId,
    cursor,
    limit = DEFAULT_PAGINATION_LIMIT,
    active,
  }: GetFeedListQuery): Promise<FeedList> {
    const rows = await this.db
      .select()
      .from(feeds)
      .where(
        and(
          eq(feeds.ownerId, ownerId),
          active === undefined ? undefined : eq(feeds.active, active),
          cursor ? lt(feeds.id, cursor) : undefined,
        ),
      )
      .orderBy(desc(feeds.id))
      .limit(limit + 1);

    const page = toPage(
      rows.map((row) => toFeedResponse(row)),
      limit,
      (feed) => feed.id,
    );

    return FeedList.decode(page);
  }
}
