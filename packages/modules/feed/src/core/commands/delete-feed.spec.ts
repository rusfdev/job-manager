import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { FeedId } from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { type DeleteFeedCommand, DeleteFeedHandler } from "./delete-feed.js";
import { UpdateFeedHandler } from "./update-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new DeleteFeedHandler(db);
  const findFeed = async (id: FeedId) => {
    const [row] = await db.select().from(feeds).where(eq(feeds.id, id));
    return row;
  };
  return { actor, stranger, handler, findFeed };
}

describe("DeleteFeedHandler", () => {
  it("deletes only the given feed", async () => {
    const { actor, stranger, handler, findFeed } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id });
    const secondFeed = await seedFeed(db, { ownerId: actor.id });
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: feed.id });

    assert(result.isOk);
    expect(await findFeed(feed.id)).toBeUndefined();
    expect(await findFeed(secondFeed.id)).toEqual(secondFeed);
    expect(await findFeed(strangerFeed.id)).toEqual(strangerFeed);
    expect(await db.$count(feeds)).toBe(2);
  });

  it("deletes the feed by the first of two simultaneous requests and returns FeedNotFoundError for the second", async () => {
    const { actor, handler } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id });

    const cmd = { ownerId: actor.id, feedId: feed.id } satisfies DeleteFeedCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(cmd),
      () => handler.execute(cmd),
    ]);

    assert(first.isOk);
    assert(!second.isOk);
    expect(second.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("deletes the feed and returns FeedNotFoundError for a simultaneous update", async () => {
    const { actor, handler } = await setup();
    const updateHandler = new UpdateFeedHandler(db);
    const feed = await seedFeed(db, { ownerId: actor.id, active: true });

    const [deleted, updated] = await runConcurrently(db, [
      () => handler.execute({ ownerId: actor.id, feedId: feed.id }),
      () => updateHandler.execute({ ownerId: actor.id, feedId: feed.id, active: false }),
    ]);

    assert(deleted.isOk);
    assert(!updated.isOk);
    expect(updated.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({ ownerId: actor.id, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns FeedNotFoundError for a feed of another user and keeps it", async () => {
    const { actor, stranger, handler, findFeed } = await setup();
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: strangerFeed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await findFeed(strangerFeed.id)).toEqual(strangerFeed);
    expect(await db.$count(feeds)).toBe(1);
  });
});
