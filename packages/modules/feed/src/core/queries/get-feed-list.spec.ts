import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FeedId, FeedList, PaginationLimit } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { toFeedResponse } from "../mappers/feed-mapper.js";
import { GetFeedListHandler } from "./get-feed-list.js";

const OLDEST_ID = FeedId.parse("01900000-0000-7000-8000-000000000001");
const MIDDLE_ID = FeedId.parse("01900000-0000-7000-8000-000000000002");
const NEWEST_ID = FeedId.parse("01900000-0000-7000-8000-000000000003");

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new GetFeedListHandler(db) };
}

describe("GetFeedListHandler", () => {
  it("returns only the feeds of the owner, newest first", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const middle = await seedFeed(db, { ownerId, id: MIDDLE_ID, active: false });
    const newest = await seedFeed(db, { ownerId, id: NEWEST_ID, active: true });
    const oldest = await seedFeed(db, { ownerId, id: OLDEST_ID, active: true });
    await seedFeed(db, { ownerId: anotherOwner.id });

    const list = await handler.execute({ ownerId });

    expect(list).toEqual(
      FeedList.decode({
        items: [toFeedResponse(newest), toFeedResponse(middle), toFeedResponse(oldest)],
        nextCursor: null,
      }),
    );
  });

  it.each([true, false])("returns only the feeds with active=%s", async (active) => {
    const { ownerId, handler } = await setup();
    const feed = await seedFeed(db, { ownerId, active });
    await seedFeed(db, { ownerId, active: !active });

    const list = await handler.execute({ ownerId, active });

    expect(list).toEqual(
      FeedList.decode({
        items: [toFeedResponse(feed)],
        nextCursor: null,
      }),
    );
  });

  it("returns every feed once when the pages are read by the cursor", async () => {
    const { ownerId, handler } = await setup();
    const limit = PaginationLimit.decode(2);
    const oldest = await seedFeed(db, { ownerId, id: OLDEST_ID });
    const middle = await seedFeed(db, { ownerId, id: MIDDLE_ID });
    const newest = await seedFeed(db, { ownerId, id: NEWEST_ID });

    const firstPage = await handler.execute({ ownerId, limit });
    const secondPage = await handler.execute({ ownerId, limit, cursor: MIDDLE_ID });

    expect(firstPage).toEqual(
      FeedList.decode({
        items: [toFeedResponse(newest), toFeedResponse(middle)],
        nextCursor: MIDDLE_ID,
      }),
    );
    expect(secondPage).toEqual(
      FeedList.decode({
        items: [toFeedResponse(oldest)],
        nextCursor: null,
      }),
    );
  });
});
