import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import {
  DjinniSettings,
  type FeedId,
  FeedInterval,
  TelegramSettings,
  Version,
} from "@job-manager/contract";
import { type Database, feeds, type SelectFeed } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedFeed } from "../__tests__/seed-feed.js";
import { InvalidFeedSettingsError } from "../domain/errors/invalid-feed-settings-error.js";
import { FeedNotFoundError } from "../errors/feed-not-found-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { UpdateFeedHandler } from "./update-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new UpdateFeedHandler(new FeedRepository(db)) };
}

describe("UpdateFeedHandler", () => {
  it("saves the changes and the new schedule of only the given feed", async () => {
    const { ownerId, handler } = await setup();
    const oldFields = {
      settings: DjinniSettings.decode({ keywords: ["old"] }),
      interval: FeedInterval.enum["1h"],
      active: true,
      lastCollectedAt: new Date("2026-01-01T12:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T13:00:00Z"),
      version: Version.decode(1),
    };
    const settings = DjinniSettings.decode({ keywords: ["new"] });
    const interval = FeedInterval.enum["15m"];
    const active = false;
    const anotherFeed = await seedFeed(db, { ownerId, ...oldFields });
    const feed = await seedFeed(db, { ownerId, ...oldFields });

    const result = await handler.execute({
      ownerId,
      feedId: feed.id,
      settings,
      interval,
      active,
    });

    assert(result.isOk);
    expect(new Set(await db.select().from(feeds))).toEqual(
      new Set<SelectFeed>([
        anotherFeed,
        {
          ...feed,
          settings,
          interval,
          active,
          nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
          version: Version.decode(2),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("keeps the interval, the activity and the schedule when only the settings change", async () => {
    const { ownerId, handler } = await setup();
    const settings = DjinniSettings.decode({ keywords: ["new"] });
    const feed = await seedFeed(db, {
      ownerId,
      settings: DjinniSettings.decode({ keywords: ["old"] }),
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: new Date("2026-01-01T12:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T18:00:00Z"),
      version: Version.decode(1),
    });

    const result = await handler.execute({ ownerId, feedId: feed.id, settings });

    assert(result.isOk);
    expect(await db.select().from(feeds)).toEqual([
      { ...feed, settings, version: Version.decode(2), updatedAt: expect.any(Date) },
    ] satisfies SelectFeed[]);
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { ownerId, handler } = await setup();
    const feedId = generateId<FeedId>();

    const result = await handler.execute({ ownerId, feedId, active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another user and changes nothing", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const feed = await seedFeed(db, { ownerId: anotherOwner.id, active: true });

    const result = await handler.execute({ ownerId, feedId: feed.id, active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(await db.select().from(feeds)).toEqual([feed]);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", async () => {
    const { ownerId, handler } = await setup();
    const feed = await seedFeed(db, {
      ownerId,
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: ["old"] }),
      active: true,
    });

    const result = await handler.execute({
      ownerId,
      feedId: feed.id,
      settings: TelegramSettings.decode({ foo: "foo", bar: "bar" }),
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(await db.select().from(feeds)).toEqual([feed]);
  });
});
