import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import type { QueryHandler } from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import { type Database, feeds } from "@job-manager/database";

export type GetDueFeedIdsQueryParams = {
  now: Date;
};

export type GetDueFeedIdsQueryResult = FeedId[];

export class GetDueFeedIdsQuery implements QueryHandler<
  GetDueFeedIdsQueryParams,
  GetDueFeedIdsQueryResult
> {
  constructor(private readonly db: Database) {}

  async execute({ now }: GetDueFeedIdsQueryParams): Promise<GetDueFeedIdsQueryResult> {
    const dueAt = sql`${feeds.lastCollectedAt} + ${feeds.interval} * interval '1 minute'`;

    const rows = await this.db
      .select({ id: feeds.id })
      .from(feeds)
      .where(and(eq(feeds.active, true), or(isNull(feeds.lastCollectedAt), lte(dueAt, now))));

    return rows.map((row) => row.id);
  }
}
