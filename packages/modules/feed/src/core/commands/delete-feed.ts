import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, UserId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";

export type DeleteFeedCommand = {
  ownerId: UserId;
  feedId: FeedId;
};

export type DeleteFeedResult = Result<void, FeedNotFoundError>;

@Injectable()
export class DeleteFeedHandler implements CommandHandler<DeleteFeedCommand, DeleteFeedResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute(cmd: DeleteFeedCommand): Promise<DeleteFeedResult> {
    const [deleted] = await this.db
      .delete(feeds)
      .where(and(eq(feeds.id, cmd.feedId), eq(feeds.ownerId, cmd.ownerId)))
      .returning({ id: feeds.id });

    return deleted ? ok() : err(new FeedNotFoundError(cmd.feedId));
  }
}
