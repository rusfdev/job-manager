import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import type { FeedId } from "@job-manager/contracts/feeds";
import { createActor } from "../../__tests__/actor.fixture.js";
import { createDjinniFeed } from "../../__tests__/feed.fixture.js";
import { InMemoryFeedCollectionQueue } from "../../__tests__/in-memory-feed-collection.queue.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { RequestFeedCollectionHandler } from "./request-feed-collection.js";

function setup() {
  const actor = createActor();
  const feeds = new InMemoryFeedRepository();
  const queue = new InMemoryFeedCollectionQueue();
  const handler = new RequestFeedCollectionHandler(feeds, queue);
  return { actor, feeds, queue, handler };
}

describe("RequestFeedCollectionHandler", () => {
  it("enqueues the feed of the actor", async () => {
    const { actor, feeds, queue, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id });
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id });

    assert(result.isOk);
    expect(queue.enqueued).toEqual([feed.id]);
  });

  it("enqueues a paused feed of the actor", async () => {
    const { actor, feeds, queue, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id, active: false });
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id });

    assert(result.isOk);
    expect(queue.enqueued).toEqual([feed.id]);
  });

  it("returns FeedNotFoundError for a feed of another actor and enqueues nothing", async () => {
    const { actor, feeds, queue, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id });
    await feeds.save(feed);

    const result = await handler.execute({ actor: createActor(), feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.enqueued).toEqual([]);
  });

  it("returns FeedNotFoundError for a missing feed and enqueues nothing", async () => {
    const { actor, queue, handler } = setup();

    const result = await handler.execute({ actor, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.enqueued).toEqual([]);
  });
});
