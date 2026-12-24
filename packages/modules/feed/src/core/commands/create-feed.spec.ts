import { assert, beforeAll, describe, expect, it } from "vitest";
import { DjinniSettings, FeedInterval } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createCollector } from "../__tests__/create-collector.js";
import { createTestUser } from "../__tests__/create-test-user.js";
import type { FeedSnapshot } from "../domain/feed.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import { CreateFeedHandler } from "./create-feed.js";

const DJINNI_SOURCE = {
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
  const sources = new SourceCollectorRegistry();
  const handler = new CreateFeedHandler(feeds, sources);
  return { ownerId, feeds, sources, handler };
}

describe("CreateFeedHandler", () => {
  it("saves the feed of the actor and returns it", async () => {
    const { ownerId, feeds, sources, handler } = await setup();
    sources.register(createCollector("djinni"));

    const result = await handler.execute({
      ownerId,
      source: DJINNI_SOURCE,
      interval: FeedInterval.enum["6h"],
      active: false,
    });
    assert(result.isOk);

    const stored = await feeds.findById(result.value);
    assert(stored);

    const expected: Omit<FeedSnapshot, "id" | "version" | "nextCollectionAt"> = {
      ownerId,
      source: { ...DJINNI_SOURCE, name: "Djinni" },
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: null,
    };

    expect(stored.toSnapshot()).toMatchObject(expected);
  });

  it("returns UnknownSourceError for a source without an implementation", async () => {
    const { ownerId, handler } = await setup();

    const result = await handler.execute({
      ownerId,
      source: DJINNI_SOURCE,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });
});
