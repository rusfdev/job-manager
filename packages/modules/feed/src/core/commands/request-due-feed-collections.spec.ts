import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import type { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { RequestDueFeedCollectionsHandler } from "./request-due-feed-collections.js";

const NOW = new Date("2026-01-01T12:00:00Z");

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  const queue = {
    add: vi.fn<CollectFeedQueue["add"]>().mockResolvedValue(),
    addBulk: vi.fn<CollectFeedQueue["addBulk"]>().mockResolvedValue(),
  };
  const handler = new RequestDueFeedCollectionsHandler(
    new FeedRepository(db),
    queue as unknown as CollectFeedQueue,
  );
  const getQueuedFeedIds = () =>
    queue.addBulk.mock.calls.flatMap(([feeds]) => feeds.map(({ feedId }) => feedId)).toSorted();
  return { ownerId: owner.id, handler, getQueuedFeedIds };
}

describe("RequestDueFeedCollectionsHandler", () => {
  it("queues the feeds whose collection time has come and returns their count", async () => {
    const { ownerId, handler, getQueuedFeedIds } = await setup();
    const overdueFeed = await seedFeed(db, {
      ownerId,
      active: true,
      nextCollectionAt: new Date("2026-01-01T11:00:00Z"),
    });
    const dueNowFeed = await seedFeed(db, { ownerId, active: true, nextCollectionAt: NOW });

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(2);
    expect(getQueuedFeedIds()).toEqual([overdueFeed.id, dueNowFeed.id].toSorted());
  });

  it("does not queue a feed due a millisecond later", async () => {
    const { ownerId, handler, getQueuedFeedIds } = await setup();
    await seedFeed(db, {
      ownerId,
      active: true,
      nextCollectionAt: new Date("2026-01-01T12:00:00.001Z"),
    });

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(0);
    expect(getQueuedFeedIds()).toEqual([]);
  });

  it("does not queue an inactive feed", async () => {
    const { ownerId, handler, getQueuedFeedIds } = await setup();
    await seedFeed(db, { ownerId, active: false, nextCollectionAt: NOW });

    const count = await handler.execute({ now: NOW });

    expect(count).toBe(0);
    expect(getQueuedFeedIds()).toEqual([]);
  });
});
