import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { CollectFeedQueue } from "../queues/collect-feed-queue.js";

export type RequestFeedCollectionCommand = {
  ownerId: UserId;
  feedId: FeedId;
};

export type RequestFeedCollectionResult = Result<void, FeedNotFoundError>;

@Injectable()
export class RequestFeedCollectionHandler implements CommandHandler<
  RequestFeedCollectionCommand,
  RequestFeedCollectionResult
> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly queue: CollectFeedQueue,
  ) {}

  async execute(cmd: RequestFeedCollectionCommand): Promise<RequestFeedCollectionResult> {
    const [feed] = await this.db
      .select({ id: feeds.id })
      .from(feeds)
      .where(and(eq(feeds.id, cmd.feedId), eq(feeds.ownerId, cmd.ownerId)));
    if (!feed) return err(new FeedNotFoundError(cmd.feedId));
    await this.queue.add({ feedId: feed.id });
    return ok();
  }
}
