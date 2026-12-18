import { Inject, Injectable } from "@nestjs/common";
import type { CommandHandler } from "@job-manager/common";
import { FEED_QUEUE, type FeedQueue } from "../ports/feed-queue.js";
import { FEED_REPOSITORY, type FeedRepository } from "../ports/feed-repository.js";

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
    @Inject(FEED_REPOSITORY) private readonly feeds: FeedRepository,
    @Inject(FEED_QUEUE) private readonly queue: FeedQueue,
  ) {}

  async execute({
    now,
  }: RequestDueFeedCollectionsCommand): Promise<RequestDueFeedCollectionsResult> {
    const ids = await this.feeds.findIdsDueForCollection(now);

    await this.queue.addBulk(ids.map((feedId) => ({ name: "collect-feed", data: { feedId } })));

    return ids.length;
  }
}
