import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import { AggregateVersion } from "@job-manager/common";
import { type FeedId, FeedInterval, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings.error.js";
import { Feed, type FeedSnapshot } from "./feed.aggregate.js";

const NOW = new Date("2026-12-15T12:00:00Z");

function createFeed(interval: FeedInterval = FeedInterval.enum["1h"]): Feed<"djinni"> {
  const created = Feed.create({
    now: NOW,
    id: generateId(),
    ownerId: generateId(),
    sourceKey: "djinni",
    settings: SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] }),
    interval,
  });
  assert(created.isOk);
  return created.value;
}

describe("Feed", () => {
  it("creates the feed with the settings parsed by the schema of its source", () => {
    const id = generateId<FeedId>();
    const ownerId = generateId<UserId>();
    const settings = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["kotlin", "java", "java"] });

    const created = Feed.create({
      now: NOW,
      id,
      ownerId,
      sourceKey: "djinni",
      settings,
      interval: FeedInterval.enum["6h"],
      active: false,
    });

    assert(created.isOk);

    const expected: FeedSnapshot<"djinni"> = {
      id,
      ownerId,
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].settings.decode(settings),
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: null,
      nextCollectionAt: NOW,
      version: AggregateVersion.decode(0),
    };

    expect(created.value.toSnapshot()).toEqual(expected);
  });

  it("returns InvalidFeedSettingsError for settings of another source on creation", () => {
    const created = Feed.create<"djinni" | "telegram">({
      now: NOW,
      id: generateId(),
      ownerId: generateId(),
      sourceKey: "telegram",
      settings: SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] }),
    });

    assert(!created.isOk);
    expect(created.error).toBeInstanceOf(InvalidFeedSettingsError);
  });

  it("changes only the given fields", () => {
    const feed = createFeed(FeedInterval.enum["6h"]);

    const snapshot = feed.toSnapshot();
    const settings = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["kotlin", "java", "java"] });

    const updated = feed.update({
      settings,
      interval: FeedInterval.enum["15m"],
    });

    const expected: FeedSnapshot<"djinni"> = {
      ...snapshot,
      settings: SOURCE_SETTINGS["djinni"].settings.decode(settings),
      interval: FeedInterval.enum["15m"],
    };

    assert(updated.isOk);
    expect(feed.toSnapshot()).toEqual(expected);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", () => {
    const created = Feed.create<"djinni" | "telegram">({
      now: NOW,
      id: generateId(),
      ownerId: generateId(),
      sourceKey: "djinni",
      settings: SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["foo", "bar"] }),
      interval: FeedInterval.enum["15m"],
      active: true,
    });

    assert(created.isOk);

    const snapshot = created.value.toSnapshot();

    const updated = created.value.update({
      settings: SOURCE_SETTINGS["telegram"].raw.decode({ foo: "foo", bar: "bar" }),
      interval: FeedInterval.enum["1h"],
      active: false,
    });

    assert(!updated.isOk);
    expect(updated.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(created.value.toSnapshot()).toEqual(snapshot);
  });
});

describe("Feed collection schedule", () => {
  it("records the collection time and schedules the next collection after the interval", () => {
    const feed = createFeed(FeedInterval.enum["1h"]);
    const at = new Date("2026-12-15T13:00:00Z");

    feed.recordCollection(at);

    expect(feed.lastCollectedAt).toEqual(at);
    expect(feed.nextCollectionAt).toEqual(new Date("2026-12-15T14:00:00Z"));
  });

  it("reschedules the next collection from the last one when the interval changes", () => {
    const feed = createFeed(FeedInterval.enum["1h"]);
    feed.recordCollection(new Date("2026-12-15T13:00:00Z"));

    const updated = feed.update({ interval: FeedInterval.enum["15m"] });

    assert(updated.isOk);
    expect(feed.nextCollectionAt).toEqual(new Date("2026-12-15T13:15:00Z"));
  });
});
