import { DrizzleQueryError, eq } from "drizzle-orm";
import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { err, ok } from "@job-manager/lib/result";
import {
  DjinniSettings,
  type FeedId,
  FeedInterval,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import {
  type Database,
  database,
  feeds,
  type SelectFeed,
  type SelectVacancy,
  vacancies,
} from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { ImportVacanciesHandler } from "@job-manager/vacancy";
import { createCollector } from "../__tests__/create-collector.js";
import { seedFeed } from "../__tests__/seed-feed.js";
import { scheduleNextCollection } from "../domain/feed.js";
import { SourceFailedError } from "../errors/source-failed-error.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import type { ParsedPost, SourceCollector } from "../sources/source-collector.js";
import { CollectFeedHandler, type CollectFeedResult } from "./collect-feed.js";
import { UpdateFeedHandler } from "./update-feed.js";

type CollectedValue = Extract<CollectFeedResult, { isOk: true }>["value"];

const NOW = new Date("2026-01-01T12:00:00Z");

const POST: ParsedPost = {
  url: VacancyUrl.decode("https://djinni.co/jobs/1-rust"),
  position: VacancyPosition.decode("Rust Developer"),
  description: VacancyDescription.decode("<p>Remote team</p>"),
};

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

async function setup({ importDatabase = db } = {}) {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const collect = vi
    .fn<SourceCollector<"djinni">["collect"]>()
    .mockResolvedValue(ok({ posts: [], rejected: [] }));
  const sources = new SourceCollectorRegistry();
  sources.register(createCollector("djinni", collect));
  const handler = new CollectFeedHandler(db, sources, new ImportVacanciesHandler(importDatabase));
  const findFeed = async (id: FeedId) => {
    const [row] = await db.select().from(feeds).where(eq(feeds.id, id));
    return row;
  };
  return { actor, stranger, collect, handler, findFeed };
}

describe("CollectFeedHandler", () => {
  it("imports the collected posts for the owner and schedules the next collection of only the given feed", async () => {
    const { actor, stranger, collect, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const { signal } = new AbortController();
    const strangerFeed = await seedFeed(db, {
      ownerId: stranger.id,
      interval: FeedInterval.enum["24h"],
    });
    const settings = DjinniSettings.decode({ keywords: ["rust"] });
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      settings,
      interval: FeedInterval.enum["15m"],
      active: false,
    });
    const postWithoutContent: ParsedPost = {
      url: VacancyUrl.decode("https://djinni.co/jobs/2-rust"),
      position: VacancyPosition.decode("Rust Lead"),
      description: VacancyDescription.decode("<script>alert(1)</script>"),
    };
    collect.mockResolvedValue(
      ok({
        posts: [POST, postWithoutContent],
        rejected: [
          { data: { title: "No link" }, reason: "invalid" },
          { data: { title: "No description" }, reason: "invalid" },
        ],
      }),
    );

    const result = await handler.execute({ feedId: feed.id, signal });
    assert(result.isOk);

    const [vacancy] = await db.select().from(vacancies);
    assert(vacancy);

    expect(result.value).toEqual({
      skipped: false,
      found: 2,
      created: 1,
      rejected: 3,
    } satisfies CollectedValue);
    expect(collect.mock.calls).toEqual([[settings, signal]]);
    expect(vacancy).toEqual({
      ...POST,
      id: vacancy.id,
      ownerId: actor.id,
      status: vacancy.status,
      createdAt: vacancy.createdAt,
      updatedAt: vacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await db.$count(vacancies)).toBe(1);
    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, feed.interval),
    } satisfies SelectFeed);
    expect(await findFeed(strangerFeed.id)).toEqual(strangerFeed);
    expect(await db.$count(feeds)).toBe(2);
  });

  it("skips a missing feed", async () => {
    const { collect, handler } = await setup();

    const result = await handler.execute({ feedId: generateId<FeedId>() });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: true } satisfies CollectedValue);
    expect(collect).not.toHaveBeenCalled();
    expect(await db.$count(feeds)).toBe(0);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("does not bring back a feed that was deleted during its collection", async () => {
    const { actor, collect, handler } = await setup();
    const feed = await seedFeed(db, { ownerId: actor.id });
    collect.mockImplementation(async () => {
      await db.delete(feeds).where(eq(feeds.id, feed.id));
      return ok({ posts: [], rejected: [] });
    });

    const result = await handler.execute({ feedId: feed.id });

    assert(result.isOk);
    expect(result.value).toEqual({
      skipped: false,
      found: 0,
      created: 0,
      rejected: 0,
    } satisfies CollectedValue);
    expect(await db.$count(feeds)).toBe(0);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("schedules the next collection by the new interval when the interval changes right before it is recorded", async () => {
    const { actor, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const updateHandler = new UpdateFeedHandler(db);
    const interval = FeedInterval.enum["15m"];
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: null,
    });

    const [updated, collected] = await runConcurrently(db, [
      () => updateHandler.execute({ ownerId: actor.id, feedId: feed.id, interval }),
      () => handler.execute({ feedId: feed.id }),
    ]);
    assert(updated.isOk);
    assert(collected.isOk);

    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      interval,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, interval),
    } satisfies SelectFeed);
    expect(await db.$count(feeds)).toBe(1);
  });

  it("schedules the next collection from the new collection when the interval changes right after it is recorded", async () => {
    const { actor, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const updateHandler = new UpdateFeedHandler(db);
    const interval = FeedInterval.enum["15m"];
    const feed = await seedFeed(db, {
      ownerId: actor.id,
      interval: FeedInterval.enum["1h"],
      lastCollectedAt: null,
    });

    const [collected, updated] = await runConcurrently(db, [
      () => handler.execute({ feedId: feed.id }),
      () => updateHandler.execute({ ownerId: actor.id, feedId: feed.id, interval }),
    ]);
    assert(collected.isOk);
    assert(updated.isOk);

    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      interval,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, interval),
    } satisfies SelectFeed);
    expect(await db.$count(feeds)).toBe(1);
  });

  it("returns the error of the source and schedules the next collection", async () => {
    const { actor, collect, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const error = new SourceFailedError();
    const feed = await seedFeed(db, { ownerId: actor.id });
    collect.mockResolvedValue(err(error));

    const result = await handler.execute({ feedId: feed.id });
    assert(!result.isOk);

    expect(result.error).toBe(error);
    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, feed.interval),
    } satisfies SelectFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("rethrows an unexpected error of the source and schedules the next collection", async () => {
    const { actor, collect, handler, findFeed } = await setup();
    vi.setSystemTime(NOW);
    const error = new Error("Unexpected source error");
    const feed = await seedFeed(db, { ownerId: actor.id });
    collect.mockRejectedValue(error);

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, feed.interval),
    } satisfies SelectFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("rethrows an error of the import and schedules the next collection", async () => {
    const closedDatabase = database({ url: "postgres://closed.invalid/closed" });
    await closedDatabase.$client.end();
    const { actor, collect, handler, findFeed } = await setup({ importDatabase: closedDatabase });
    vi.setSystemTime(NOW);
    const feed = await seedFeed(db, { ownerId: actor.id });
    collect.mockResolvedValue(ok({ posts: [POST], rejected: [] }));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBeInstanceOf(DrizzleQueryError);

    expect(await findFeed(feed.id)).toEqual({
      ...feed,
      updatedAt: NOW,
      lastCollectedAt: NOW,
      nextCollectionAt: scheduleNextCollection(NOW, feed.interval),
    } satisfies SelectFeed);
    expect(await db.$count(feeds)).toBe(1);
    expect(await db.$count(vacancies)).toBe(0);
  });
});
