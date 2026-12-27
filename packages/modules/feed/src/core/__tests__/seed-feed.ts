import { randomInt } from "node:crypto";
import type { SetRequired } from "type-fest";
import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { minutesToMs } from "@job-manager/lib/time";
import { DEFAULT_FEED_INTERVAL, DjinniSettings, FeedInterval } from "@job-manager/contract";
import { type Database, feeds, type InsertFeed, type SelectFeed } from "@job-manager/database";

const MINUTES_IN_YEAR = 365 * 24 * 60;

function randomInterval(): FeedInterval {
  const intervals = FeedInterval.options.filter((interval) => interval !== DEFAULT_FEED_INTERVAL);
  const interval = intervals[randomInt(intervals.length)];
  assert(interval);
  return interval;
}

function randomDate(): Date {
  return new Date(Date.UTC(2025, 0, 1) + minutesToMs(randomInt(MINUTES_IN_YEAR)));
}

export async function seedFeed(
  db: Database,
  feed: SetRequired<Partial<InsertFeed>, "ownerId">,
): Promise<SelectFeed> {
  const id = feed.id ?? generateId();
  const [row] = await db
    .insert(feeds)
    .values({
      id,
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: [`seeded ${id}`] }),
      interval: randomInterval(),
      active: randomInt(2) === 1,
      nextCollectionAt: randomDate(),
      ...feed,
    })
    .returning();
  assert(row);
  return row;
}
