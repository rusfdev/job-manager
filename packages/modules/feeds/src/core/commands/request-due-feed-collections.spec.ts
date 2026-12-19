import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import { SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { type Database, feeds as feedsTable } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import type { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { RequestDueFeedCollectionsHandler } from "./request-due-feed-collections.js";

const NOW = new Date("2026-12-15T12:00:00Z");

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

beforeEach(async () => {
  await db.delete(feedsTable);
});

function setup() {
  const feeds = new FeedRepository(db);
  const queue = { add: vi.fn(), addBulk: vi.fn() };
  const handler = new RequestDueFeedCollectionsHandler(feeds, queue as unknown as CollectFeedQueue);
  return { feeds, queue, handler };
}

function createFeed(ownerId: UserId, keyword: string): Feed {
  return unwrap(
    Feed.create({
      now: NOW,
      id: generateId(),
      ownerId,
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].raw.decode({ keywords: [keyword] }),
    }),
  );
}

describe("RequestDueFeedCollectionsHandler", () => {
  it("adds the feeds due for collection to the queue and returns their count", async () => {
    const { feeds, queue, handler } = setup();
    const due = createFeed(await createTestUser(db), "go");
    const collected = createFeed(await createTestUser(db), "rust");
    collected.recordCollection(NOW);
    await feeds.save(due);
    await feeds.save(collected);

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(1);
    expect(queue.addBulk).toHaveBeenCalledExactlyOnceWith([{ feedId: due.id }]);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it("adds nothing and returns zero when no feed is due", async () => {
    const { queue, handler } = setup();

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(0);
    expect(queue.addBulk).toHaveBeenCalledExactlyOnceWith([]);
    expect(queue.add).not.toHaveBeenCalled();
  });
});
