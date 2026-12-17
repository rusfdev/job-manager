import type { CommandHandler } from "@job-manager/common";
import type { FeedRepository } from "../../domain/feed.repository.js";
import type { FeedCollectionQueue } from "../ports/feed-collection-queue.js";

export type RequestDueFeedCollectionsCommand = {
  now: Date;
};

export type RequestDueFeedCollectionsResult = number;

export class RequestDueFeedCollectionsHandler implements CommandHandler<
  RequestDueFeedCollectionsCommand,
  RequestDueFeedCollectionsResult
> {
  constructor(
    private readonly feeds: FeedRepository,
    private readonly queue: FeedCollectionQueue,
  ) {}

  async execute({
    now,
  }: RequestDueFeedCollectionsCommand): Promise<RequestDueFeedCollectionsResult> {
    const ids = await this.feeds.findIdsDueForCollection(now);

    await Promise.all(ids.map((id) => this.queue.add({ feedId: id })));

    return ids.length;
  }
}
