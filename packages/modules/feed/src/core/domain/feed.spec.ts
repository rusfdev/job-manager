import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/common";
import {
  DjinniSettings,
  type FeedId,
  FeedInterval,
  TelegramSettings,
  type UserId,
  Version,
} from "@job-manager/contract";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings-error.js";
import { Feed, type FeedSnapshot } from "./feed.js";

const NOW = new Date("2026-12-15T12:00:00Z");

const GO_SOURCE = {
  key: "djinni" as const,
  settings: DjinniSettings.decode({ keywords: ["go"] }),
};

function createFeed(interval: FeedInterval = FeedInterval.enum["1h"]): Feed {
  return Feed.create({
    now: NOW,
    id: generateId(),
    ownerId: generateId(),
    source: GO_SOURCE,
    interval,
  });
}

describe("Feed", () => {
  it("creates the feed with the given source and its name", () => {
    const id = generateId<FeedId>();
    const ownerId = generateId<UserId>();
    const source = {
      key: "djinni" as const,
      settings: DjinniSettings.decode({ keywords: ["kotlin", "java", "java"] }),
    };

    const feed = Feed.create({
      now: NOW,
      id,
      ownerId,
      source,
      interval: FeedInterval.enum["6h"],
      active: false,
    });

    const expected: FeedSnapshot = {
      id,
      ownerId,
      source: { ...source, name: "Djinni" },
      interval: FeedInterval.enum["6h"],
      active: false,
      lastCollectedAt: null,
      nextCollectionAt: NOW,
      version: Version.decode(0),
    };

    expect(feed.toSnapshot()).toEqual(expected);
  });

  it("changes only the given fields", () => {
    const feed = createFeed(FeedInterval.enum["6h"]);

    const snapshot = feed.toSnapshot();
    const settings = DjinniSettings.decode({
      keywords: ["kotlin", "java", "java"],
    });

    const updated = feed.update({
      settings,
      interval: FeedInterval.enum["15m"],
    });

    const expected: FeedSnapshot = {
      ...snapshot,
      source: { key: "djinni", name: "Djinni", settings },
      interval: FeedInterval.enum["15m"],
    };

    assert(updated.isOk);
    expect(feed.toSnapshot()).toEqual(expected);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", () => {
    const feed = Feed.create({
      now: NOW,
      id: generateId(),
      ownerId: generateId(),
      source: {
        key: "djinni" as const,
        settings: DjinniSettings.decode({ keywords: ["foo", "bar"] }),
      },
      interval: FeedInterval.enum["15m"],
      active: true,
    });

    const snapshot = feed.toSnapshot();

    const updated = feed.update({
      settings: TelegramSettings.decode({ foo: "foo", bar: "bar" }),
      interval: FeedInterval.enum["1h"],
      active: false,
    });

    assert(!updated.isOk);
    expect(updated.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(feed.toSnapshot()).toEqual(snapshot);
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
