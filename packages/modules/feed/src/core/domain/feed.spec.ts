import { assert, describe, expect, it } from "vitest";
import {
  DjinniSettings,
  FeedInterval,
  type FeedSource,
  TelegramSettings,
} from "@job-manager/contract";
import { InvalidSourceSettingsError, scheduleNextCollection, toFeedSource } from "./feed.js";

describe("toFeedSource", () => {
  it("returns the source with its name and the given settings", () => {
    const settings = DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] });

    const result = toFeedSource("djinni", settings);

    assert(result.isOk);
    expect(result.value).toEqual({ key: "djinni", name: "Djinni", settings } satisfies FeedSource);
  });

  it("returns InvalidSourceSettingsError for the settings of another source", () => {
    const settings = TelegramSettings.decode({ foo: "foo", bar: "bar" });

    const result = toFeedSource("djinni", settings);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidSourceSettingsError);
  });
});

describe("scheduleNextCollection", () => {
  it("returns the time of the collection plus the interval", () => {
    const collectedAt = new Date("2026-01-01T10:00:00Z");

    const nextCollectionAt = scheduleNextCollection(collectedAt, FeedInterval.enum["15m"]);

    expect(nextCollectionAt).toEqual(new Date("2026-01-01T10:15:00Z"));
  });
});
