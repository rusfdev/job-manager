import type { SetRequired } from "type-fest";
import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { DjinniSettings, FeedInterval, Version } from "@job-manager/contract";
import { type Database, feeds, type InsertFeed, type SelectFeed } from "@job-manager/database";

export async function seedFeed(
  db: Database,
  feed: SetRequired<Partial<InsertFeed>, "ownerId">,
): Promise<SelectFeed> {
  const [row] = await db
    .insert(feeds)
    .values({
      id: generateId(),
      sourceKey: "djinni",
      settings: DjinniSettings.decode({ keywords: ["foo", "bar"] }),
      interval: FeedInterval.enum["1h"],
      active: true,
      nextCollectionAt: new Date("2026-01-01T00:00:00Z"),
      version: Version.decode(1),
      ...feed,
    })
    .returning();
  assert(row);
  return row;
}
