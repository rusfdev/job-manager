import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/common";
import { DjinniSettings, type FeedId, FeedInterval, TelegramSettings } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { InvalidFeedSettingsError } from "../domain/errors/invalid-feed-settings-error.js";
import { Feed } from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { UpdateFeedHandler } from "./update-feed.js";

const GO_SOURCE = {
  key: "djinni" as const,
  settings: DjinniSettings.decode({ keywords: ["go"] }),
};
const KOTLIN_SETTINGS = DjinniSettings.decode({ keywords: ["kotlin"] });
const TELEGRAM_SETTINGS = TelegramSettings.decode({ foo: "foo", bar: "bar" });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const feeds = new FeedRepository(db);
  const handler = new UpdateFeedHandler(feeds);
  return { ownerId, feeds, handler };
}

describe("UpdateFeedHandler", () => {
  it("saves the feed with the given changes", async () => {
    const { ownerId, feeds, handler } = await setup();
    const feed = Feed.create({
      now: new Date(),
      id: generateId(),
      ownerId,
      source: GO_SOURCE,
    });
    await feeds.save(feed);

    const result = await handler.execute({
      ownerId,
      feedId: feed.id,
      settings: KOTLIN_SETTINGS,
      interval: FeedInterval.enum["15m"],
      active: false,
    });
    assert(result.isOk);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.toSnapshot()).toMatchObject({
      source: { key: "djinni", name: "Djinni", settings: KOTLIN_SETTINGS },
      interval: FeedInterval.enum["15m"],
      active: false,
    });
  });
});

describe("UpdateFeedHandler errors", () => {
  it("returns FeedNotFoundError for a missing feed", async () => {
    const { ownerId, handler } = await setup();

    const result = await handler.execute({ ownerId, feedId: generateId<FeedId>(), active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another actor and changes nothing", async () => {
    const { ownerId, feeds, handler } = await setup();
    const feed = Feed.create({
      now: new Date(),
      id: generateId(),
      ownerId: await createTestUser(db),
      source: GO_SOURCE,
    });
    await feeds.save(feed);

    const result = await handler.execute({ ownerId, feedId: feed.id, active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    const stored = await feeds.findById(feed.id);
    expect(stored?.active).toBe(true);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", async () => {
    const { ownerId, feeds, handler } = await setup();
    const feed = Feed.create({
      now: new Date(),
      id: generateId(),
      ownerId,
      source: GO_SOURCE,
    });
    await feeds.save(feed);

    const result = await handler.execute({
      ownerId,
      feedId: feed.id,
      settings: TELEGRAM_SETTINGS,
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    const stored = await feeds.findById(feed.id);
    expect(stored?.active).toBe(true);
  });
});
