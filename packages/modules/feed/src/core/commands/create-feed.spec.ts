import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DjinniSettings, FeedInterval, Version } from "@job-manager/contract";
import { type Database, feeds, type SelectFeed } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { createCollector } from "../__tests__/create-collector.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import { CreateFeedHandler } from "./create-feed.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const owner = await seedUser(db);
  const sources = new SourceCollectorRegistry();
  const handler = new CreateFeedHandler(new FeedRepository(db), sources);
  return { ownerId: owner.id, sources, handler };
}

describe("CreateFeedHandler", () => {
  it("saves a new feed due for collection now and returns its id", async () => {
    const { ownerId, sources, handler } = await setup();
    const settings = DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] });
    const interval = FeedInterval.enum["6h"];
    const active = false;
    const now = new Date("2026-01-01T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"], now });
    sources.register(createCollector("djinni"));

    const result = await handler.execute({
      ownerId,
      source: { key: "djinni", settings },
      interval,
      active,
    });

    assert(result.isOk);
    expect(await db.select().from(feeds)).toEqual([
      {
        id: result.value,
        ownerId,
        sourceKey: "djinni",
        settings,
        interval,
        active,
        lastCollectedAt: null,
        nextCollectionAt: now,
        version: Version.decode(1),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectFeed[]);
  });

  it("returns UnknownSourceError for a source without a collector and saves nothing", async () => {
    const { ownerId, sources, handler } = await setup();
    sources.register(createCollector("telegram"));

    const result = await handler.execute({
      ownerId,
      source: {
        key: "djinni",
        settings: DjinniSettings.decode({ keywords: ["go"] }),
      },
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
    expect(await db.select().from(feeds)).toEqual([]);
  });
});
