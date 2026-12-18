import type { Queue } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib";
import type { FeedId } from "@job-manager/contracts/feeds";
import { BullmqFeedQueue } from "./bullmq-feed-queue.js";

function setup() {
  const bullmq = { add: vi.fn(), addBulk: vi.fn() };
  const queue = new BullmqFeedQueue(bullmq as unknown as Queue);
  return { bullmq, queue };
}

function options(feedId: FeedId) {
  return {
    deduplication: { id: feedId },
    attempts: 1,
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 1000 },
  };
}

describe("BullmqFeedQueue", () => {
  it("adds a job deduplicated by the feed", async () => {
    const { bullmq, queue } = setup();
    const feedId = generateId<FeedId>();

    await queue.add({ name: "collect-feed", data: { feedId } });

    expect(bullmq.add).toHaveBeenCalledExactlyOnceWith("collect-feed", { feedId }, options(feedId));
  });

  it("adds several jobs with one call, each deduplicated by its feed", async () => {
    const { bullmq, queue } = setup();
    const first = generateId<FeedId>();
    const second = generateId<FeedId>();

    await queue.addBulk([
      { name: "collect-feed", data: { feedId: first } },
      { name: "collect-feed", data: { feedId: second } },
    ]);

    expect(bullmq.addBulk).toHaveBeenCalledExactlyOnceWith([
      { name: "collect-feed", data: { feedId: first }, opts: options(first) },
      { name: "collect-feed", data: { feedId: second }, opts: options(second) },
    ]);
  });

  it("does not call BullMQ for an empty list", async () => {
    const { bullmq, queue } = setup();

    await queue.addBulk([]);

    expect(bullmq.addBulk).not.toHaveBeenCalled();
  });
});
