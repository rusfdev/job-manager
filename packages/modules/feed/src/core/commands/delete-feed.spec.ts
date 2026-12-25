import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { DjinniSettings } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { DeleteFeedHandler } from "./delete-feed.js";

const GO_SOURCE = {
  key: "djinni" as const,
  settings: DjinniSettings.decode({ keywords: ["go"] }),
};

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
    const feed = Feed.create({
      now: new Date(),
      id: generateId(),
      ownerId,
      source: GO_SOURCE,
    });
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
    const feed = Feed.create({
      now: new Date(),
      id: generateId(),
      ownerId: await createTestUser(db),
      source: GO_SOURCE,
    });
    await feeds.save(feed);

    const result = await handler.execute({ ownerId, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await feeds.findById(feed.id)).not.toBeNull();
  });
});
