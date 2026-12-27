import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { FeedId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { toFeed } from "../mappers/feed-mapper.js";
import { GetFeedHandler } from "./get-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new GetFeedHandler(db);
  return { actor, stranger, handler };
}

describe("GetFeedHandler", () => {
  it("returns the given feed", async () => {
    const { actor, handler } = await setup();
    await seedFeed(db, { ownerId: actor.id });
    const feed = await seedFeed(db, { ownerId: actor.id });
    await seedFeed(db, { ownerId: actor.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: feed.id });

    assert(result.isOk);
    expect(result.value).toEqual(toFeed(feed));
    expect(await db.$count(feeds)).toBe(3);
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({ ownerId: actor.id, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns FeedNotFoundError for a feed of another user", async () => {
    const { actor, stranger, handler } = await setup();
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: strangerFeed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(1);
  });
});
