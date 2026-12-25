import { Injectable } from "@nestjs/common";
import { generateId } from "@job-manager/lib/id";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { FeedId, FeedInterval, FeedSource, UserId } from "@job-manager/contract";
import { Feed } from "../domain/feed.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";

export type CreateFeedCommand = {
  ownerId: UserId;
  source: Pick<FeedSource, "key" | "settings">;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type CreateFeedResult = Result<FeedId, UnknownSourceError>;

@Injectable()
export class CreateFeedHandler implements CommandHandler<CreateFeedCommand, CreateFeedResult> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly sources: SourceCollectorRegistry,
  ) {}

  async execute(cmd: CreateFeedCommand): Promise<CreateFeedResult> {
    const { ownerId, ...rest } = cmd;

    if (!this.sources.get(rest.source.key)) return err(new UnknownSourceError(rest.source.key));

    const feed = Feed.create({
      ...rest,
      id: generateId(),
      ownerId,
      now: new Date(),
    });

    await this.feeds.save(feed);

    return ok(feed.id);
  }
}
