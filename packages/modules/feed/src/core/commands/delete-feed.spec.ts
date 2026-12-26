import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { FeedId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { DeleteFeedHandler } from "./delete-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new DeleteFeedHandler(new FeedRepository(db)) };
}

describe("DeleteFeedHandler", () => {
  it("deletes only the given feed", async () => {
    const { ownerId, handler } = await setup();
    const feed1 = await seedFeed(db, { ownerId });
    const feed2 = await seedFeed(db, { ownerId });
    const feed3 = await seedFeed(db, { ownerId });

    const result = await handler.execute({ ownerId, feedId: feed1.id });

    assert(result.isOk);
    expect(await db.select().from(feeds)).toEqual([feed2, feed3]);
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { ownerId, handler } = await setup();
    const feedId = generateId<FeedId>();

    const result = await handler.execute({ ownerId, feedId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another user and keeps it", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const feed = await seedFeed(db, { ownerId: anotherOwner.id });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.select().from(feeds)).toEqual([feed]);
  });
});
