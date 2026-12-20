import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib";
import type { QueryHandler } from "@job-manager/common";
import type { FeedDto, FeedId } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { type Database, feeds } from "@job-manager/database";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { toFeedDto } from "./to-feed-dto.js";

export type GetFeedQuery = {
  ownerId: UserId;
  feedId: FeedId;
};

export type GetFeedResult = Result<FeedDto, FeedNotFoundError>;

@Injectable()
export class GetFeedHandler implements QueryHandler<GetFeedQuery, GetFeedResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId, feedId }: GetFeedQuery): Promise<GetFeedResult> {
    const [row] = await this.db
      .select()
      .from(feeds)
      .where(and(eq(feeds.id, feedId), eq(feeds.ownerId, ownerId)));

    return row ? ok(toFeedDto(row)) : err(new FeedNotFoundError());
  }
}
