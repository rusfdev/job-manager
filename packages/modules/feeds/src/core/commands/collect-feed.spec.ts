import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { err, generateId, ok } from "@job-manager/lib";
import { type FeedId, FeedSource } from "@job-manager/contracts/feeds";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import type { ImportJobsHandler } from "@job-manager/jobs";
import { createCollector } from "../__tests__/create-collector.js";
import { createTestUser } from "../__tests__/create-test-user.js";
import { Feed } from "../domain/feed.js";
import { SourceFailedError } from "../errors/source-failed-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import type { ParsedPost, RejectedPost, SourceCollector } from "../sources/source-collector.js";
import { CollectFeedHandler } from "./collect-feed.js";

type Collect = SourceCollector<"djinni">["collect"];

const NOW = new Date("2026-12-15T12:00:00Z");

const POSTS: ParsedPost[] = [
  {
    url: JobUrl.parse("https://djinni.co/jobs/1-rust"),
    position: JobPosition.parse("Rust Developer"),
    description: JobDescription.parse("Remote, full-time"),
  },
];

const REJECTED: RejectedPost[] = [{ data: {}, reason: "invalid" }];

const GO_SOURCE = FeedSource.decode({ key: "djinni", settings: { keywords: ["go"] } });

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function setup() {
  const feeds = new FeedRepository(db);
  const sources = new SourceCollectorRegistry();
  const importJobs = {
    execute: vi.fn<ImportJobsHandler["execute"]>(() =>
      Promise.resolve({ created: 1, duplicates: 0, rejected: 0 }),
    ),
  };
  const handler = new CollectFeedHandler(
    feeds,
    sources,
    importJobs as unknown as ImportJobsHandler,
  );
  return { feeds, sources, importJobs, handler };
}

async function createSavedFeed(feeds: FeedRepository): Promise<Feed> {
  const feed = Feed.create({
    now: NOW,
    id: generateId(),
    ownerId: await createTestUser(db),
    source: GO_SOURCE,
  });
  await feeds.save(feed);
  return feed;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CollectFeedHandler", () => {
  it("imports the posts the collector collects with the feed settings and records the collection time", async () => {
    const { feeds, sources, importJobs, handler } = setup();
    const feed = await createSavedFeed(feeds);
    const collect = vi.fn<Collect>(() => Promise.resolve(ok({ posts: POSTS, rejected: REJECTED })));
    sources.register(createCollector("djinni", collect));
    const controller = new AbortController();

    const result = await handler.execute({ feedId: feed.id, signal: controller.signal });

    assert(result.isOk);
    expect(result.value).toEqual({
      skipped: false,
      found: 1,
      created: 1,
      duplicates: 0,
      rejected: 1,
    });
    expect(collect).toHaveBeenCalledExactlyOnceWith(feed.source.settings, controller.signal);
    expect(importJobs.execute).toHaveBeenCalledExactlyOnceWith({
      ownerId: feed.ownerId,
      posts: POSTS,
    });
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("skips a missing feed", async () => {
    const { importJobs, handler } = setup();

    const result = await handler.execute({ feedId: generateId<FeedId>() });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: true });
    expect(importJobs.execute).not.toHaveBeenCalled();
  });
});

describe("CollectFeedHandler errors", () => {
  it("returns the error of the source without importing and records the collection time", async () => {
    const { feeds, sources, importJobs, handler } = setup();
    const feed = await createSavedFeed(feeds);
    const error = new SourceFailedError();
    sources.register(createCollector("djinni", () => Promise.resolve(err(error))));

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBe(error);
    expect(importJobs.execute).not.toHaveBeenCalled();
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("returns UnknownSourceError for a source without an implementation and records the collection time", async () => {
    const { feeds, handler } = setup();
    const feed = await createSavedFeed(feeds);

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("rethrows the error the import throws and records the collection time", async () => {
    const { feeds, sources, importJobs, handler } = setup();
    const feed = await createSavedFeed(feeds);
    sources.register(
      createCollector("djinni", () => Promise.resolve(ok({ posts: POSTS, rejected: [] }))),
    );
    const error = new Error("boom");
    importJobs.execute.mockRejectedValueOnce(error);

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("rethrows the error the source throws and records the collection time", async () => {
    const { feeds, sources, handler } = setup();
    const feed = await createSavedFeed(feeds);
    const error = new Error("boom");
    sources.register(createCollector("djinni", () => Promise.reject(error)));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });
});
