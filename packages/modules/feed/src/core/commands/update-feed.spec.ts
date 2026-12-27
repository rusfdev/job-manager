import { eq } from "drizzle-orm";
import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { DjinniSettings, type FeedId, FeedInterval, TelegramSettings } from "@job-manager/contract";
import { type Database, feeds, type SelectFeed } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { InvalidSourceSettingsError, scheduleNextCollection } from "../domain/feed.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { toFeed } from "../mappers/feed-mapper.js";
import { type UpdateFeedCommand, UpdateFeedHandler } from "./update-feed.js";

const NOW = new Date("2026-01-01T12:00:00Z");

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new UpdateFeedHandler(db);
  const findFeed = async (id: FeedId) => {
    const [row] = await db.select().from(feeds).where(eq(feeds.id, id));
    return row;
  };
  return { actor, stranger, handler, findFeed };
}

describe("UpdateFeedHandler", () => {
  it("updates only the given feed, schedules its next collection from the last one and returns it", async () => {
    const { actor, stranger, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const lastCollectedAt = new Date("2026-01-01T10:00:00Z");
    const secondFeed = await seedFeed(db, { ownerId: actor.id, lastCollectedAt });
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["1h"],
      active: true,
      lastCollectedAt,
    });
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id, lastCollectedAt });

    const cmd = {
      ownerId: actor.id,
      feedId: feed.id,
      settings: DjinniSettings.decode({ keywords: ["new"], excludeKeywords: ["old"] }),
      interval: FeedInterval.enum["15m"],
      active: false,
    } satisfies UpdateFeedCommand;

    const expectedFeed: SelectFeed = {
      ...feed,
      updatedAt: NOW,
      settings: cmd.settings,
      interval: cmd.interval,
      active: cmd.active,
      nextCollectionAt: scheduleNextCollection(lastCollectedAt, cmd.interval),
    };

    const result = await handler.execute(cmd);
    assert(result.isOk);

    expect(await findFeed(feed.id)).toEqual(expectedFeed);
    expect(await findFeed(secondFeed.id)).toEqual(secondFeed);
    expect(await findFeed(strangerFeed.id)).toEqual(strangerFeed);
    expect(await db.$count(feeds)).toBe(3);
    expect(result.value).toEqual(toFeed(expectedFeed));
  });

  it("keeps the other fields when only the settings change", async () => {
    const { actor, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: new Date("2026-01-01T10:00:00Z"),
    });

    const cmd = {
      ownerId: actor.id,
      feedId: feed.id,
      settings: DjinniSettings.decode({ keywords: ["new"] }),
    } satisfies UpdateFeedCommand;

    const expectedFeed: SelectFeed = {
      ...feed,
      updatedAt: NOW,
      settings: cmd.settings,
    };

    const result = await handler.execute(cmd);
    assert(result.isOk);

    expect(await findFeed(feed.id)).toEqual(expectedFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(result.value).toEqual(toFeed(expectedFeed));
  });

  it("changes nothing and returns the feed when nothing is given", async () => {
    const { actor, handler, findFeed } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id });

    const result = await handler.execute({ ownerId: actor.id, feedId: feed.id });
    assert(result.isOk);

    expect(await findFeed(feed.id)).toEqual(feed);
    expect(await db.$count(feeds)).toBe(1);
    expect(result.value).toEqual(toFeed(feed));
  });

  it("keeps the next collection of a never collected feed when the interval changes", async () => {
    const { actor, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: null,
    });

    const cmd = {
      ownerId: actor.id,
      feedId: feed.id,
      interval: FeedInterval.enum["15m"],
    } satisfies UpdateFeedCommand;

    const expectedFeed: SelectFeed = {
      ...feed,
      updatedAt: NOW,
      interval: cmd.interval,
    };

    const result = await handler.execute(cmd);
    assert(result.isOk);

    expect(await findFeed(feed.id)).toEqual(expectedFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(result.value).toEqual(toFeed(expectedFeed));
  });

  it("keeps the changes of both simultaneous requests", async () => {
    const { actor, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: null,
    });

    const settingsCmd = {
      ownerId: actor.id,
      feedId: feed.id,
      settings: DjinniSettings.decode({ keywords: ["new"] }),
    } satisfies UpdateFeedCommand;
    const intervalCmd = {
      ownerId: actor.id,
      feedId: feed.id,
      interval: FeedInterval.enum["15m"],
    } satisfies UpdateFeedCommand;

    const expectedFeed: SelectFeed = {
      ...feed,
      updatedAt: NOW,
      settings: settingsCmd.settings,
      interval: intervalCmd.interval,
    };

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(settingsCmd),
      () => handler.execute(intervalCmd),
    ]);
    assert(first.isOk);
    assert(second.isOk);

    expect(await findFeed(feed.id)).toEqual(expectedFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(second.value).toEqual(toFeed(expectedFeed));
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({
      ownerId: actor.id,
      feedId: generateId<FeedId>(),
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns FeedNotFoundError for a feed of another user and changes nothing", async () => {
    const { actor, stranger, handler, findFeed } = await setup();
    const strangerFeed = await seedFeed(db, { ownerId: stranger.id, active: true });

    const result = await handler.execute({
      ownerId: actor.id,
      feedId: strangerFeed.id,
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await findFeed(strangerFeed.id)).toEqual(strangerFeed);
    expect(await db.$count(feeds)).toBe(1);
  });

  it("returns InvalidSourceSettingsError for the settings of another source and changes nothing", async () => {
    const { actor, handler, findFeed } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id, sourceKey: "djinni", active: true });

    const result = await handler.execute({
      ownerId: actor.id,
      feedId: feed.id,
      settings: TelegramSettings.decode({ foo: "foo", bar: "bar" }),
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidSourceSettingsError);
    expect(await findFeed(feed.id)).toEqual(feed);
    expect(await db.$count(feeds)).toBe(1);
  });
});
