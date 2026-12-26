import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import {
  DEFAULT_FEED_INTERVAL,
  DjinniSettings,
  type FeedId,
  FeedInterval,
  FeedSource,
  TelegramSettings,
  type UserId,
  Version,
} from "@job-manager/contract";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings-error.js";
import { Feed, type FeedSnapshot } from "./feed.js";

const SNAPSHOT: FeedSnapshot = {
  id: generateId<FeedId>(),
  ownerId: generateId<UserId>(),
  source: FeedSource.decode({
    key: "djinni",
    name: "Djinni",
    settings: DjinniSettings.decode({ keywords: ["old"] }),
  }),
  interval: FeedInterval.enum["1h"],
  active: true,
  lastCollectedAt: new Date("2026-01-01T12:00:00Z"),
  nextCollectionAt: new Date("2026-01-01T13:00:00Z"),
  version: Version.decode(1),
};

describe("Feed", () => {
  it("is active and has the default interval when they are not given", () => {
    const id = generateId<FeedId>();
    const ownerId = generateId<UserId>();
    const settings = DjinniSettings.decode({ keywords: ["go"] });
    const now = new Date("2026-01-01T12:00:00Z");

    const feed = Feed.create({ id, ownerId, source: { key: "djinni", settings }, now });

    expect(feed.toSnapshot()).toEqual({
      id,
      ownerId,
      source: FeedSource.decode({ key: "djinni", name: "Djinni", settings }),
      interval: DEFAULT_FEED_INTERVAL,
      active: true,
      lastCollectedAt: null,
      nextCollectionAt: now,
      version: Version.decode(0),
    } satisfies FeedSnapshot);
  });

  it("schedules the next collection from the last one when the interval changes", () => {
    const snapshot: FeedSnapshot = {
      ...SNAPSHOT,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: new Date("2026-01-01T12:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T13:00:00Z"),
    };
    const interval = FeedInterval.enum["15m"];
    const feed = Feed.restore(snapshot);

    const result = feed.update({ interval });

    assert(result.isOk);
    expect(feed.toSnapshot()).toEqual({
      ...snapshot,
      interval,
      nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
    } satisfies FeedSnapshot);
  });

  it("keeps the next collection of a never collected feed when the interval changes", () => {
    const snapshot: FeedSnapshot = {
      ...SNAPSHOT,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: null,
      nextCollectionAt: new Date("2026-01-01T12:00:00Z"),
    };
    const interval = FeedInterval.enum["15m"];
    const feed = Feed.restore(snapshot);

    const result = feed.update({ interval });

    assert(result.isOk);
    expect(feed.toSnapshot()).toEqual({ ...snapshot, interval } satisfies FeedSnapshot);
  });

  it("returns InvalidFeedSettingsError for settings of another source and changes nothing", () => {
    const snapshot: FeedSnapshot = {
      ...SNAPSHOT,
      source: FeedSource.decode({
        key: "djinni",
        name: "Djinni",
        settings: DjinniSettings.decode({ keywords: ["old"] }),
      }),
      interval: FeedInterval.enum["1h"],
      active: true,
    };
    const feed = Feed.restore(snapshot);

    const result = feed.update({
      settings: TelegramSettings.decode({ foo: "foo", bar: "bar" }),
      interval: FeedInterval.enum["15m"],
      active: false,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(feed.toSnapshot()).toEqual(snapshot);
  });
});
