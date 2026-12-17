import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { FeedInterval, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { createSource } from "../../__tests__/source.fixture.js";
import { InvalidFeedSettingsError } from "../../domain/errors/invalid-feed-settings.error.js";
import type { FeedSnapshot } from "../../domain/feed.aggregate.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import { SourceRegistry } from "../source-registry.js";
import { CreateFeedHandler } from "./create-feed.js";

const RAW_DJINNI_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });
const RAW_TELEGRAM_SETTINGS = SOURCE_SETTINGS["telegram"].raw.decode({ foo: "foo", bar: "bar" });

function setup() {
  const actor: Actor = { id: generateId<UserId>() };
  const feeds = new InMemoryFeedRepository();
  const sources = new SourceRegistry();
  const handler = new CreateFeedHandler(feeds, sources);
  return { actor, feeds, sources, handler };
}

describe("CreateFeedHandler", () => {
  it("saves the feed of the actor and returns it", async () => {
    const { actor, feeds, sources, handler } = setup();
    sources.register(createSource("djinni"));

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: RAW_DJINNI_SETTINGS,
      interval: FeedInterval.enum["6h"],
      active: false,
    });
    assert(result.isOk);

    const stored = await feeds.findById(result.value);
    assert(stored);

    const expected: Omit<FeedSnapshot<"djinni">, "id" | "version" | "nextCollectionAt"> = {
      ownerId: actor.id,
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].settings.decode(RAW_DJINNI_SETTINGS),
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: null,
    };

    expect(stored.toSnapshot()).toMatchObject(expected);
  });

  it("returns UnknownSourceError for a source without an implementation", async () => {
    const { actor, handler } = setup();

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: RAW_DJINNI_SETTINGS,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });

  it("returns InvalidFeedSettingsError for settings of another source", async () => {
    const { actor, sources, handler } = setup();
    sources.register(createSource("djinni"));

    const result = await handler.execute<"djinni" | "telegram">({
      actor,
      sourceKey: "djinni",
      settings: RAW_TELEGRAM_SETTINGS,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
  });

  it("returns FeedAlreadyExistsError for settings of a feed the actor already has", async () => {
    const { actor, sources, handler } = setup();
    sources.register(createSource("djinni"));

    const execute = () => {
      return handler.execute({
        actor,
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
