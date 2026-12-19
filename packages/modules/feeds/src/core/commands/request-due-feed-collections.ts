import { Injectable } from "@nestjs/common";
import type { CommandHandler } from "@job-manager/common";
import { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";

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
    private readonly feeds: FeedRepository,
    private readonly queue: CollectFeedQueue,
  ) {}

  async execute({
    now,
  }: RequestDueFeedCollectionsCommand): Promise<RequestDueFeedCollectionsResult> {
    const ids = await this.feeds.findIdsDueForCollection(now);

    await this.queue.addBulk(ids.map((feedId) => ({ feedId })));

    return ids.length;
  }
}
