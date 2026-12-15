import type { CommandHandler } from "@job-manager/common";
import type { DueFeedIds } from "../ports/due-feed-ids.port.js";
import type { FeedCollectionQueue } from "../ports/feed-collection-queue.port.js";

export type EnqueueDueFeedsCommand = {
  now: Date;
};

export type EnqueueDueFeedsResult = number;

export class EnqueueDueFeedsHandler implements CommandHandler<
  EnqueueDueFeedsCommand,
  EnqueueDueFeedsResult
> {
  constructor(
    private readonly dueFeedIds: DueFeedIds,
    private readonly queue: FeedCollectionQueue,
  ) {}

  async execute({ now }: EnqueueDueFeedsCommand): Promise<EnqueueDueFeedsResult> {
    const ids = await this.dueFeedIds.execute({ now });

    await Promise.all(ids.map((id) => this.queue.enqueue(id)));

    return ids.length;
  }
}
