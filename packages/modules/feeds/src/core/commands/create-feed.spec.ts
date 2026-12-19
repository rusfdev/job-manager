import { assert, beforeAll, describe, expect, it } from "vitest";
import { FeedInterval, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createSource } from "../__tests__/create-source.js";
import { createTestUser } from "../__tests__/create-test-user.js";
import { InvalidFeedSettingsError } from "../domain/errors/invalid-feed-settings-error.js";
import type { FeedSnapshot } from "../domain/feed.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceRegistry } from "../sources/source-registry.js";
import { CreateFeedHandler } from "./create-feed.js";

const RAW_DJINNI_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });
const RAW_TELEGRAM_SETTINGS = SOURCE_SETTINGS["telegram"].raw.decode({ foo: "foo", bar: "bar" });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const feeds = new FeedRepository(db);
  const sources = new SourceRegistry();
  const handler = new CreateFeedHandler(feeds, sources);
  return { ownerId, feeds, sources, handler };
}

describe("CreateFeedHandler", () => {
  it("saves the feed of the actor and returns it", async () => {
    const { ownerId, feeds, sources, handler } = await setup();
    sources.register(createSource("djinni"));

    const result = await handler.execute({
      ownerId,
      sourceKey: "djinni",
      settings: RAW_DJINNI_SETTINGS,
      interval: FeedInterval.enum["6h"],
      active: false,
    });
    assert(result.isOk);

    const stored = await feeds.findById(result.value);
    assert(stored);

    const expected: Omit<FeedSnapshot<"djinni">, "id" | "version" | "nextCollectionAt"> = {
      ownerId,
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].settings.decode(RAW_DJINNI_SETTINGS),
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
      sourceKey: "djinni",
      settings: RAW_DJINNI_SETTINGS,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });

  it("returns InvalidFeedSettingsError for settings of another source", async () => {
    const { ownerId, sources, handler } = await setup();
    sources.register(createSource("djinni"));

    const result = await handler.execute<"djinni" | "telegram">({
      ownerId,
      sourceKey: "djinni",
      settings: RAW_TELEGRAM_SETTINGS,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
  });

  it("returns FeedAlreadyExistsError for settings of a feed the actor already has", async () => {
    const { ownerId, sources, handler } = await setup();
    sources.register(createSource("djinni"));

    const execute = () => {
      return handler.execute({
        ownerId,
        sourceKey: "djinni",
        settings: RAW_DJINNI_SETTINGS,
      });
    };

    const firstExecute = await execute();
    assert(firstExecute.isOk);

    const secondExecute = await execute();
    assert(!secondExecute.isOk);

    expect(secondExecute.error).toBeInstanceOf(FeedAlreadyExistsError);
  });
});
