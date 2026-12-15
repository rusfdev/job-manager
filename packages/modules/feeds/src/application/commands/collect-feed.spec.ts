import { afterEach, assert, beforeEach, describe, expect, it, vi } from "vitest";
import { err, generateId, ok } from "@job-manager/lib";
import type { FeedId } from "@job-manager/contracts/feeds";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import { createDjinniFeed } from "../../__tests__/feed.fixture.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { createDjinniSource } from "../../__tests__/source.fixture.js";
import { SourceFailedError } from "../errors/source-failed.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import type { RejectedPost, Source, SourcePost } from "../ports/source.port.js";
import { SourceRegistry } from "../source-registry.js";
import { CollectFeedHandler } from "./collect-feed.js";

const NOW = new Date("2026-12-15T12:00:00Z");

const POSTS: SourcePost[] = [
  {
    url: JobUrl.parse("https://djinni.co/jobs/1-rust"),
    position: JobPosition.parse("Rust Developer"),
    description: JobDescription.parse("Remote, full-time"),
  },
];

const REJECTED: RejectedPost[] = [{ raw: {}, reason: "invalid" }];

type Collect = Source<"djinni">["collect"];

const OUTCOMES: { outcome: string; collect: Collect | undefined }[] = [
  { outcome: "returns posts", collect: () => Promise.resolve(ok({ posts: [], rejected: [] })) },
  { outcome: "fails", collect: () => Promise.resolve(err(new SourceFailedError())) },
  { outcome: "is not registered", collect: undefined },
];

function setup() {
  const feeds = new InMemoryFeedRepository();
  const sources = new SourceRegistry();
  const handler = new CollectFeedHandler(feeds, sources);
  return { feeds, sources, handler };
}

describe("CollectFeedHandler", () => {
  it("passes the feed settings and the command signal to the source", async () => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    const collect = vi.fn<Collect>(() => Promise.resolve(ok({ posts: [], rejected: [] })));
    sources.register(createDjinniSource(collect));
    const controller = new AbortController();

    await handler.execute({ feedId: feed.id, signal: controller.signal });

    expect(collect).toHaveBeenCalledExactlyOnceWith(feed.settings, controller.signal);
  });

  it("returns the posts and rejected posts of the source", async () => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    sources.register(
      createDjinniSource(() => Promise.resolve(ok({ posts: POSTS, rejected: REJECTED }))),
    );

    const result = await handler.execute({ feedId: feed.id });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: false, posts: POSTS, rejected: REJECTED });
  });

  it("returns the error of the source", async () => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    const error = new SourceFailedError();
    sources.register(createDjinniSource(() => Promise.resolve(err(error))));

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBe(error);
  });

  it("returns UnknownSourceError for a source without an implementation", async () => {
    const { feeds, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });

  it("rethrows the error the source throws", async () => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    const error = new Error("boom");
    sources.register(createDjinniSource(() => Promise.reject(error)));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);
  });

  it("skips a missing feed without collecting it", async () => {
    const { feeds, sources, handler } = setup();
    const collect = vi.fn<Collect>();
    sources.register(createDjinniSource(collect));
    const recordCollection = vi.spyOn(feeds, "recordCollection");

    const result = await handler.execute({ feedId: generateId<FeedId>() });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: true });
    expect(collect).not.toHaveBeenCalled();
    expect(recordCollection).not.toHaveBeenCalled();
  });
});

describe("CollectFeedHandler collection time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(OUTCOMES)("records the collection time when the source $outcome", async ({ collect }) => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    if (collect) sources.register(createDjinniSource(collect));

    await handler.execute({ feedId: feed.id });

    const collectedFeed = await feeds.findById(feed.id);

    assert(collectedFeed);
    expect(collectedFeed.lastCollectedAt).toEqual(NOW);
  });

  it("records the collection time when the source throws", async () => {
    const { feeds, sources, handler } = setup();
    const feed = createDjinniFeed();
    await feeds.save(feed);
    const error = new Error("boom");
    sources.register(createDjinniSource(() => Promise.reject(error)));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    const collectedFeed = await feeds.findById(feed.id);

    assert(collectedFeed);
    expect(collectedFeed.lastCollectedAt).toEqual(NOW);
  });
});
