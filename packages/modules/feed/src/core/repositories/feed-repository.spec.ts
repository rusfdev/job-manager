import { eq } from "drizzle-orm";
import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import { OptimisticConcurrencyError } from "@job-manager/common";
import { DjinniSettings, FeedInterval, type UserId } from "@job-manager/contract";
import { type Database, feeds as feedsTable } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import { FeedRepository } from "./feed-repository.js";

const NOW = new Date("2026-12-15T12:00:00Z");
const GO_SOURCE = {
  key: "djinni" as const,
  settings: DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] }),
};
const KOTLIN_SETTINGS = DjinniSettings.decode({ keywords: ["kotlin", "java"] });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function createFeed(ownerId: UserId): Feed {
  return Feed.create({
    now: NOW,
    id: generateId(),
    ownerId,
    source: GO_SOURCE,
    interval: FeedInterval.enum["6h"],
    active: false,
  });
}

describe("FeedRepository", () => {
  it("restores a created feed as it was saved", async () => {
    const feeds = new FeedRepository(db);
    const feed = createFeed(await createTestUser(db));

    await feeds.save(feed);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.toSnapshot()).toEqual({ ...feed.toSnapshot(), version: 1 });
  });

  it("fills the source name on load and does not persist it", async () => {
    const feeds = new FeedRepository(db);
    const feed = createFeed(await createTestUser(db));

    await feeds.save(feed);

    const [row] = await db.select().from(feedsTable).where(eq(feedsTable.id, feed.id));
    assert(row);
    expect(row).not.toHaveProperty("name");
    expect(row).toMatchObject({ sourceKey: "djinni" });
    expect(row.settings).toEqual(GO_SOURCE.settings);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.source).toEqual({ ...GO_SOURCE, name: "Djinni" });
  });

  it("restores an updated feed with all its changes", async () => {
    const feeds = new FeedRepository(db);
    const feed = createFeed(await createTestUser(db));
    await feeds.save(feed);
    const reloaded = await feeds.findById(feed.id);
    assert(reloaded);

    unwrap(
      reloaded.update({
        settings: KOTLIN_SETTINGS,
        interval: FeedInterval.enum["24h"],
        active: true,
      }),
    );
    reloaded.recordCollection(new Date("2026-12-15T13:00:00Z"));
    await feeds.save(reloaded);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.toSnapshot()).toEqual({ ...reloaded.toSnapshot(), version: 2 });
  });

  it("rejects a stale version with OptimisticConcurrencyError and keeps the first save", async () => {
    const feeds = new FeedRepository(db);
    const feed = createFeed(await createTestUser(db));
    await feeds.save(feed);
    const first = await feeds.findById(feed.id);
    const second = await feeds.findById(feed.id);
    assert(first && second);

    unwrap(first.update({ active: true }));
    unwrap(second.update({ interval: FeedInterval.enum["24h"] }));
    await feeds.save(first);

    await expect(feeds.save(second)).rejects.toBeInstanceOf(OptimisticConcurrencyError);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.toSnapshot()).toEqual({ ...first.toSnapshot(), version: 2 });
  });
});
