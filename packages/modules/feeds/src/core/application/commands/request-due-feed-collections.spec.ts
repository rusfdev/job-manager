import { describe, expect, it } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import { SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedCollectionQueue } from "../../__tests__/in-memory-feed-collection-queue.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { Feed } from "../../domain/feed.aggregate.js";
import { RequestDueFeedCollectionsHandler } from "./request-due-feed-collections.js";

const NOW = new Date("2026-12-15T12:00:00Z");

function setup() {
  const feeds = new InMemoryFeedRepository();
  const queue = new InMemoryFeedCollectionQueue();
  const handler = new RequestDueFeedCollectionsHandler(feeds, queue);
  return { feeds, queue, handler };
}

function createFeed(keyword: string): Feed {
  return unwrap(
    Feed.create({
      now: NOW,
      id: generateId(),
      ownerId: generateId<UserId>(),
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].raw.decode({ keywords: [keyword] }),
    }),
  );
}

describe("RequestDueFeedCollectionsHandler", () => {
  it("adds the feeds due for collection to the queue and returns their count", async () => {
    const { feeds, queue, handler } = setup();
    const due = createFeed("go");
    const collected = createFeed("rust");
    collected.recordCollection(NOW);
    await feeds.save(due);
    await feeds.save(collected);

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(1);
    expect(queue.added).toEqual([{ feedId: due.id }]);
  });

  it("adds nothing and returns zero when no feed is due", async () => {
    const { queue, handler } = setup();

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(0);
    expect(queue.added).toEqual([]);
  });
});
