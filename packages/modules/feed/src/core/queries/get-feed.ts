import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { QueryHandler } from "@job-manager/common";
import type { Feed, FeedId, UserId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { toFeedResponse } from "../mappers/feed-mapper.js";

export type GetFeedQuery = {
  ownerId: UserId;
  feedId: FeedId;
};

export type GetFeedResult = Result<Feed, FeedNotFoundError>;

@Injectable()
export class GetFeedHandler implements QueryHandler<GetFeedQuery, GetFeedResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId, feedId }: GetFeedQuery): Promise<GetFeedResult> {
    const [row] = await this.db
      .select()
      .from(feeds)
      .where(and(eq(feeds.id, feedId), eq(feeds.ownerId, ownerId)));

    return row ? ok(toFeedResponse(row)) : err(new FeedNotFoundError(feedId));
  }
}
