import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { IsoDateTime } from "@job-manager/lib/time";
import { DjinniSettings, Feed, FeedInterval, FeedSource } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { GetFeedHandler } from "./get-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new GetFeedHandler(db) };
}

describe("GetFeedHandler", () => {
  it("returns the given feed of the owner with the name of its source", async () => {
    const { ownerId, handler } = await setup();
    const settings = DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] });
    const interval = FeedInterval.enum["6h"];
    const active = false;
    const lastCollectedAt = IsoDateTime.decode("2026-01-03T10:00:00.000Z");
    const nextCollectionAt = IsoDateTime.decode("2026-01-03T16:00:00.000Z");
    const createdAt = IsoDateTime.decode("2026-01-01T03:04:05.678Z");
    const updatedAt = IsoDateTime.decode("2026-01-02T04:05:06.789Z");
    await seedFeed(db, { ownerId });
    const feed = await seedFeed(db, {
      ownerId,
      sourceKey: "djinni",
      settings,
      interval,
      active,
      lastCollectedAt: new Date(lastCollectedAt),
      nextCollectionAt: new Date(nextCollectionAt),
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(result.isOk);
    expect(result.value).toEqual(
      Feed.decode({
        id: feed.id,
        source: FeedSource.decode({ key: "djinni", name: "Djinni", settings }),
        interval,
        active,
        lastCollectedAt,
        nextCollectionAt,
        createdAt,
        updatedAt,
      }),
    );
  });

  it("returns a feed that was never collected without the time of the last collection", async () => {
    const { ownerId, handler } = await setup();
    const settings = DjinniSettings.decode({ keywords: ["go"] });
    const interval = FeedInterval.enum["1h"];
    const active = true;
    const nextCollectionAt = IsoDateTime.decode("2026-01-03T16:00:00.000Z");
    const createdAt = IsoDateTime.decode("2026-01-01T03:04:05.678Z");
    const updatedAt = IsoDateTime.decode("2026-01-02T04:05:06.789Z");
    const feed = await seedFeed(db, {
      ownerId,
      sourceKey: "djinni",
      settings,
      interval,
      active,
      lastCollectedAt: null,
      nextCollectionAt: new Date(nextCollectionAt),
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(result.isOk);
    expect(result.value).toEqual(
      Feed.decode({
        id: feed.id,
        source: FeedSource.decode({ key: "djinni", name: "Djinni", settings }),
        interval,
        active,
        lastCollectedAt: null,
        nextCollectionAt,
        createdAt,
        updatedAt,
      }),
    );
  });

  it("returns FeedNotFoundError for a feed of another user", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const feed = await seedFeed(db, { ownerId: anotherOwner.id });

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });
});
