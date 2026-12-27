import { describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import {
  DjinniSettings,
  type Feed,
  type FeedId,
  FeedInterval,
  type UserId,
} from "@job-manager/contract";
import type { SelectFeed } from "@job-manager/database";
import { toFeed } from "./feed-mapper.js";

const SETTINGS = DjinniSettings.decode({ keywords: ["go"], excludeKeywords: ["php"] });

const ROW: SelectFeed = {
  id: generateId<FeedId>(),
  ownerId: generateId<UserId>(),
  sourceKey: "djinni",
  settings: SETTINGS,
  interval: FeedInterval.enum["6h"],
  active: false,
  lastCollectedAt: new Date("2026-01-03T10:00:00Z"),
  nextCollectionAt: new Date("2026-01-03T16:00:00Z"),
  createdAt: new Date("2026-01-01T03:04:05.678Z"),
  updatedAt: new Date("2026-01-02T04:05:06.789Z"),
};

const FEED: Feed = {
  id: ROW.id,
  source: { key: "djinni", name: "Djinni", settings: SETTINGS },
  interval: ROW.interval,
  active: ROW.active,
  lastCollectedAt: IsoDateTime.decode("2026-01-03T10:00:00.000Z"),
  nextCollectionAt: IsoDateTime.decode("2026-01-03T16:00:00.000Z"),
  createdAt: IsoDateTime.decode("2026-01-01T03:04:05.678Z"),
  updatedAt: IsoDateTime.decode("2026-01-02T04:05:06.789Z"),
};

describe("toFeed", () => {
  it("returns the feed without the owner, with the name of its source and with dates as ISO strings", () => {
    expect(toFeed(ROW)).toEqual(FEED);
  });

  it("returns null as the last collection of a feed that was never collected", () => {
    expect(toFeed({ ...ROW, lastCollectedAt: null })).toEqual({
      ...FEED,
      lastCollectedAt: null,
    } satisfies Feed);
  });
});
