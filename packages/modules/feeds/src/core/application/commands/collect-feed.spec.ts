import { afterEach, assert, beforeEach, describe, expect, it, vi } from "vitest";
import { err, generateId, ok, unwrap } from "@job-manager/lib";
import { type FeedId, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { createSource } from "../../__tests__/source.fixture.js";
import { Feed } from "../../domain/feed.aggregate.js";
import { SourceFailedError } from "../errors/source-failed.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import type { RejectedPost, Source, SourcePost } from "../ports/source.port.js";
import { SourceRegistry } from "../source-registry.js";
import { CollectFeedHandler } from "./collect-feed.js";

type Collect = Source<"djinni">["collect"];

const NOW = new Date("2026-12-15T12:00:00Z");

const POSTS: SourcePost[] = [
  {
    url: JobUrl.parse("https://djinni.co/jobs/1-rust"),
    position: JobPosition.parse("Rust Developer"),
    description: JobDescription.parse("Remote, full-time"),
  },
];

const REJECTED: RejectedPost[] = [{ raw: {}, reason: "invalid" }];

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });

function setup() {
  const feeds = new InMemoryFeedRepository();
  const sources = new SourceRegistry();
  const handler = new CollectFeedHandler(feeds, sources);
  return { feeds, sources, handler };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CollectFeedHandler", () => {
  it("returns the posts the source collects with the feed settings and records the collection time", async () => {
    const { feeds, sources, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: NOW,
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);
    const collect = vi.fn<Collect>(() => Promise.resolve(ok({ posts: POSTS, rejected: REJECTED })));
    sources.register(createSource("djinni", collect));
    const controller = new AbortController();

    const result = await handler.execute({ feedId: feed.id, signal: controller.signal });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: false, posts: POSTS, rejected: REJECTED });
    expect(collect).toHaveBeenCalledExactlyOnceWith(feed.settings, controller.signal);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("skips a missing feed", async () => {
    const { handler } = setup();

    const result = await handler.execute({ feedId: generateId<FeedId>() });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: true });
  });
});

describe("CollectFeedHandler errors", () => {
  it("returns the error of the source and records the collection time", async () => {
    const { feeds, sources, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: NOW,
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);
    const error = new SourceFailedError();
    sources.register(createSource("djinni", () => Promise.resolve(err(error))));

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBe(error);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("returns UnknownSourceError for a source without an implementation and records the collection time", async () => {
    const { feeds, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: NOW,
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });

  it("rethrows the error the source throws and records the collection time", async () => {
    const { feeds, sources, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: NOW,
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);
    const error = new Error("boom");
    sources.register(createSource("djinni", () => Promise.reject(error)));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    const stored = await feeds.findById(feed.id);
    assert(stored);
    expect(stored.lastCollectedAt).toEqual(NOW);
  });
});
