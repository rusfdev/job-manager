import { assert, beforeAll, describe, expect, it, vi } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import { type FeedId, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import type { CollectFeedQueue } from "../queues/collect-feed-queue.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { RequestFeedCollectionHandler } from "./request-feed-collection.js";

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const feeds = new FeedRepository(db);
  const queue = { add: vi.fn(), addBulk: vi.fn() };
  const handler = new RequestFeedCollectionHandler(feeds, queue as unknown as CollectFeedQueue);
  return { ownerId, feeds, queue, handler };
}

describe("RequestFeedCollectionHandler", () => {
  it("adds the feed of the actor to the collection queue", async () => {
    const { ownerId, feeds, queue, handler } = await setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId,
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(result.isOk);
    expect(queue.add).toHaveBeenCalledExactlyOnceWith({ feedId: feed.id });
    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it("returns FeedNotFoundError for a missing feed and adds nothing", async () => {
    const { ownerId, queue, handler } = await setup();

    const result = await handler.execute({ ownerId, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it("returns FeedNotFoundError for a feed of another actor and adds nothing", async () => {
    const { ownerId, feeds, queue, handler } = await setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: await createTestUser(db),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.add).not.toHaveBeenCalled();
    expect(queue.addBulk).not.toHaveBeenCalled();
  });
});
