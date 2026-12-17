import { assert, describe, expect, it } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { type FeedId, FeedInterval, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { InvalidFeedSettingsError } from "../../domain/errors/invalid-feed-settings.error.js";
import { Feed } from "../../domain/feed.aggregate.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { UpdateFeedHandler } from "./update-feed.js";

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });
const KOTLIN_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["kotlin"] });
const TELEGRAM_SETTINGS = SOURCE_SETTINGS["telegram"].raw.decode({ foo: "foo", bar: "bar" });

function setup() {
  const actor: Actor = { id: generateId<UserId>() };
  const feeds = new InMemoryFeedRepository();
  const handler = new UpdateFeedHandler(feeds);
  return { actor, feeds, handler };
}

describe("UpdateFeedHandler", () => {
  it("saves the feed with the given changes", async () => {
    const { actor, feeds, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: actor.id,
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
      settings: KOTLIN_SETTINGS,
      interval: FeedInterval.enum["15m"],
      active: false,
    });
    assert(result.isOk);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.toSnapshot()).toMatchObject({
      settings: SOURCE_SETTINGS["djinni"].settings.decode(KOTLIN_SETTINGS),
      interval: FeedInterval.enum["15m"],
      active: false,
    });
  });
});

describe("UpdateFeedHandler errors", () => {
  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = setup();

    const result = await handler.execute({ actor, feedId: generateId<FeedId>(), active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another actor and changes nothing", async () => {
    const { actor, feeds, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id, active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    const stored = await feeds.findById(feed.id);
    expect(stored?.active).toBe(true);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", async () => {
    const { actor, feeds, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: actor.id,
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
      settings: TELEGRAM_SETTINGS,
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    const stored = await feeds.findById(feed.id);
    expect(stored?.active).toBe(true);
  });

  it("returns FeedAlreadyExistsError for settings of another feed of the actor", async () => {
    const { actor, feeds, handler } = setup();
    const goFeed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: actor.id,
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    const kotlinFeed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: actor.id,
        sourceKey: "djinni",
        settings: KOTLIN_SETTINGS,
      }),
    );
    await feeds.save(goFeed);
    await feeds.save(kotlinFeed);

    const result = await handler.execute({ actor, feedId: goFeed.id, settings: KOTLIN_SETTINGS });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedAlreadyExistsError);
  });
});
