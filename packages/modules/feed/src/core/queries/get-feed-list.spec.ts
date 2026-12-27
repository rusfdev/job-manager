import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PAGINATION_LIMIT,
  PaginationLimit,
  FeedId,
  type FeedList,
} from "@job-manager/contract";
import { type Database, feeds } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { toFeed } from "../mappers/feed-mapper.js";
import { GetFeedListHandler } from "./get-feed-list.js";

function createOrderedId(order: number): FeedId {
  return FeedId.parse(`01900000-0000-7000-8000-${String(order).padStart(12, "0")}`);
}

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new GetFeedListHandler(db);
  return { actor, stranger, handler };
}

describe("GetFeedListHandler", () => {
  it("returns only the feeds of the user, newest first", async () => {
    const { actor, stranger, handler } = await setup();
    const middleFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(2) });
    const newestFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(3) });
    const oldestFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(1) });
    await seedFeed(db, { ownerId: stranger.id });

    const list = await handler.execute({ ownerId: actor.id });

    expect(list).toEqual({
      items: [toFeed(newestFeed), toFeed(middleFeed), toFeed(oldestFeed)],
      nextCursor: null,
    } satisfies FeedList);
    expect(await db.$count(feeds)).toBe(4);
  });

  it.each([true, false])("returns only the feeds with active=%s", async (active) => {
    const { actor, handler } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id, active });
    await seedFeed(db, { ownerId: actor.id, active: !active });

    const list = await handler.execute({ ownerId: actor.id, active });

    expect(list).toEqual({ items: [toFeed(feed)], nextCursor: null } satisfies FeedList);
    expect(await db.$count(feeds)).toBe(2);
  });

  it("returns every feed once when the pages are read by the cursor", async () => {
    const { actor, handler } = await setup();
    const oldestFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(1) });
    const middleFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(2) });
    const newestFeed = await seedFeed(db, { ownerId: actor.id, id: createOrderedId(3) });
    const limit = PaginationLimit.decode(2);

    const firstPage = await handler.execute({ ownerId: actor.id, limit });
    const secondPage = await handler.execute({
      ownerId: actor.id,
      limit,
      cursor: middleFeed.id,
    });

    expect(firstPage).toEqual({
      items: [toFeed(newestFeed), toFeed(middleFeed)],
      nextCursor: middleFeed.id,
    } satisfies FeedList);
    expect(secondPage).toEqual({
      items: [toFeed(oldestFeed)],
      nextCursor: null,
    } satisfies FeedList);
    expect(await db.$count(feeds)).toBe(3);
  });

  it("cuts the list at DEFAULT_PAGINATION_LIMIT when no limit is given", async () => {
    const { actor, handler } = await setup();
    const [, ...newerFeeds] = await Promise.all(
      Array.from({ length: DEFAULT_PAGINATION_LIMIT + 1 }, (_, order) =>
        seedFeed(db, { ownerId: actor.id, id: createOrderedId(order) }),
      ),
    );
    const [lastFeed] = newerFeeds;
    assert(lastFeed);

    const list = await handler.execute({ ownerId: actor.id });

    expect(list).toEqual({
      items: newerFeeds.toReversed().map((feed) => toFeed(feed)),
      nextCursor: lastFeed.id,
    } satisfies FeedList);
    expect(await db.$count(feeds)).toBe(DEFAULT_PAGINATION_LIMIT + 1);
  });
});
