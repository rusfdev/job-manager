import { eq } from "drizzle-orm";
import { assert, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_FEED_INTERVAL,
  DjinniSettings,
  type FeedId,
  FeedInterval,
  TelegramSettings,
} from "@job-manager/contract";
import { type Database, feeds, type SelectFeed } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { createCollector } from "../__tests__/create-collector.js";
import { seedFeed } from "../__tests__/seed-feed.js";
import { InvalidSourceSettingsError } from "../domain/feed.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { toFeed } from "../mappers/feed-mapper.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import { type CreateFeedCommand, CreateFeedHandler } from "./create-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const actor = await seedUser(db);
  const sources = new SourceCollectorRegistry();
  const handler = new CreateFeedHandler(db, sources);
  const findFeed = async (id: FeedId) => {
    const [row] = await db.select().from(feeds).where(eq(feeds.id, id));
    return row;
  };
  return { actor, sources, handler, findFeed };
}

describe("CreateFeedHandler", () => {
  it("saves a new feed due for collection now, returns it and keeps the others", async () => {
    const { actor, sources, handler, findFeed } = await setup();
    const now = new Date("2026-01-01T12:00:00Z");
    vi.setSystemTime(now);
    sources.register(createCollector("djinni"));
    const existingFeed = await seedFeed(db, { ownerId: actor.id });

    const cmd = {
      ownerId: actor.id,
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] }),
      interval: FeedInterval.enum["6h"],
      active: false,
    } satisfies CreateFeedCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const savedFeed = await findFeed(result.value.id);
    assert(savedFeed);

    const expectedFeed: SelectFeed = {
      id: savedFeed.id,
      ownerId: cmd.ownerId,
      sourceKey: cmd.sourceKey,
      settings: cmd.settings,
      interval: cmd.interval,
      active: cmd.active,
      lastCollectedAt: null,
      nextCollectionAt: now,
      createdAt: savedFeed.createdAt,
      updatedAt: savedFeed.updatedAt,
    };

    expect(savedFeed).toEqual(expectedFeed);
    expect(await findFeed(existingFeed.id)).toEqual(existingFeed);
    expect(await db.$count(feeds)).toBe(2);
    expect(result.value).toEqual(toFeed(expectedFeed));
  });

  it("saves an active feed with the default interval when they are not given", async () => {
    const { actor, sources, handler, findFeed } = await setup();
    sources.register(createCollector("djinni"));

    const cmd = {
      ownerId: actor.id,
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: ["go"] }),
    } satisfies CreateFeedCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const savedFeed = await findFeed(result.value.id);
    assert(savedFeed);

    const expectedFeed: SelectFeed = {
      id: savedFeed.id,
      ownerId: cmd.ownerId,
      sourceKey: cmd.sourceKey,
      settings: cmd.settings,
      interval: DEFAULT_FEED_INTERVAL,
      active: true,
      lastCollectedAt: null,
      nextCollectionAt: savedFeed.nextCollectionAt,
      createdAt: savedFeed.createdAt,
      updatedAt: savedFeed.updatedAt,
    };

    expect(savedFeed).toEqual(expectedFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(result.value).toEqual(toFeed(expectedFeed));
  });

  it("returns UnknownSourceError for a source without a collector and saves nothing", async () => {
    const { actor, sources, handler } = await setup();
    sources.register(createCollector("telegram"));

    const result = await handler.execute({
      ownerId: actor.id,
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: ["go"] }),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
    expect(await db.$count(feeds)).toBe(0);
  });

  it("returns InvalidSourceSettingsError for the settings of another source and saves nothing", async () => {
    const { actor, sources, handler } = await setup();
    sources.register(createCollector("djinni"));

    const result = await handler.execute({
      ownerId: actor.id,
      sourceKey: "djinni",
      settings: TelegramSettings.decode({ foo: "foo", bar: "bar" }),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidSourceSettingsError);
    expect(await db.$count(feeds)).toBe(0);
  });
});
