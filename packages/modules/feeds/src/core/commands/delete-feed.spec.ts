import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import { SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { DeleteFeedHandler } from "./delete-feed.js";

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const feeds = new FeedRepository(db);
  const handler = new DeleteFeedHandler(feeds);
  return { ownerId, feeds, handler };
}

describe("DeleteFeedHandler", () => {
  it("deletes the feed of the actor", async () => {
    const { ownerId, feeds, handler } = await setup();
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
    expect(await feeds.findById(feed.id)).toBeNull();
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { ownerId, handler } = await setup();

    const result = await handler.execute({ ownerId, feedId: generateId() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another actor and keeps it", async () => {
    const { ownerId, feeds, handler } = await setup();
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
    expect(await feeds.findById(feed.id)).not.toBeNull();
  });
});
