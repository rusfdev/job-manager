import { describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import type { FeedId } from "@job-manager/contracts/feeds";
import { InMemoryFeedCollectionQueue } from "../../__tests__/in-memory-feed-collection.queue.js";
import type { DueFeedIds } from "../ports/due-feed-ids.port.js";
import { EnqueueDueFeedsHandler } from "./enqueue-due-feeds.js";

const NOW = new Date("2026-12-15T12:00:00Z");

function setup(dueIds: FeedId[]) {
  const dueFeedIds: DueFeedIds = {
    execute: ({ now }) => Promise.resolve(now.getTime() === NOW.getTime() ? dueIds : []),
  };
  const queue = new InMemoryFeedCollectionQueue();
  const handler = new EnqueueDueFeedsHandler(dueFeedIds, queue);
  return { queue, handler };
}

describe("EnqueueDueFeedsHandler", () => {
  it("enqueues the feeds due at the given time and returns their count", async () => {
    const dueIds = [generateId<FeedId>(), generateId<FeedId>()];
    const { queue, handler } = setup(dueIds);

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(2);
    expect(queue.enqueued).toEqual(dueIds);
  });

  it("enqueues nothing and returns zero when no feed is due", async () => {
    const { queue, handler } = setup([]);

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(0);
    expect(queue.enqueued).toEqual([]);
  });
});
