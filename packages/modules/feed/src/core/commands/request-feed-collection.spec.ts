import { assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { FeedId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import type { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { RequestFeedCollectionHandler } from "./request-feed-collection.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const queue = {
    add: vi.fn<CollectFeedQueue["add"]>().mockResolvedValue(),
    addBulk: vi.fn<CollectFeedQueue["addBulk"]>().mockResolvedValue(),
  };
  const handler = new RequestFeedCollectionHandler(db, queue as unknown as CollectFeedQueue);
  return { actor, stranger, queue, handler };
}

describe("RequestFeedCollectionHandler", () => {
  it("queues only the given feed", async () => {
    const { actor, queue, handler } = await setup();
    await seedFeed(db, { ownerId: actor.id });
    const feed = await seedFeed(db, { ownerId: actor.id, active: false });
    await seedFeed(db, { ownerId: actor.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: feed.id });

    assert(result.isOk);
    expect(queue.add.mock.calls).toEqual([[{ feedId: feed.id }]]);
    expect(await db.$count(feeds)).toBe(3);
  });

  it("returns FeedNotFoundError for a missing feed and queues nothing", async () => {
    const { actor, queue, handler } = await setup();

    const result = await handler.execute({ ownerId: actor.id, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns FeedNotFoundError for a feed of another user and queues nothing", async () => {
    const { actor, stranger, queue, handler } = await setup();
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: strangerFeed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
    expect(await db.$count(feeds)).toBe(1);
  });
});
