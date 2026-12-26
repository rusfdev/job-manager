import { assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { FeedId } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import type { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { RequestFeedCollectionHandler } from "./request-feed-collection.js";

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
  const handler = new RequestFeedCollectionHandler(
    new FeedRepository(db),
    queue as unknown as CollectFeedQueue,
  );
  return { ownerId: owner.id, queue, handler };
}

describe("RequestFeedCollectionHandler", () => {
  it("queues only the given feed", async () => {
    const { ownerId, queue, handler } = await setup();
    await seedFeed(db, { ownerId });
    const feed = await seedFeed(db, { ownerId });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(result.isOk);
    expect(queue.add.mock.calls).toEqual([[{ feedId: feed.id }]]);
  });

  it("returns FeedNotFoundError for a missing feed and queues nothing", async () => {
    const { ownerId, queue, handler } = await setup();
    const feedId = generateId<FeedId>();

    const result = await handler.execute({ ownerId, feedId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it("returns FeedNotFoundError for a feed of another user and queues nothing", async () => {
    const { ownerId, queue, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const feed = await seedFeed(db, { ownerId: anotherOwner.id });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
  });
});
