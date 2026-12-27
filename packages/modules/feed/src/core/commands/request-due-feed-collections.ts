import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, lte } from "drizzle-orm";
import type { CommandHandler } from "@job-manager/common";
import { type Database, feeds } from "@job-manager/database";
import { CollectFeedQueue } from "../queues/collect-feed-queue.js";

export type RequestDueFeedCollectionsCommand = {
  now: Date;
};

export type RequestDueFeedCollectionsResult = number;

@Injectable()
export class RequestDueFeedCollectionsHandler implements CommandHandler<
  RequestDueFeedCollectionsCommand,
  RequestDueFeedCollectionsResult
> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly queue: CollectFeedQueue,
  ) {}

  async execute(cmd: RequestDueFeedCollectionsCommand): Promise<RequestDueFeedCollectionsResult> {
    const dueFeeds = await this.db
      .select({ feedId: feeds.id })
      .from(feeds)
      .where(and(eq(feeds.active, true), lte(feeds.nextCollectionAt, cmd.now)));

    await this.queue.addBulk(dueFeeds);

    return dueFeeds.length;
  }
}
