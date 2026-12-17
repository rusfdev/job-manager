import { assert, describe, expect, it } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { type FeedId, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedCollectionQueue } from "../../__tests__/in-memory-feed-collection-queue.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { Feed } from "../../domain/feed.aggregate.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { RequestFeedCollectionHandler } from "./request-feed-collection.js";

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });

function setup() {
  const actor: Actor = { id: generateId<UserId>() };
  const feeds = new InMemoryFeedRepository();
  const queue = new InMemoryFeedCollectionQueue();
  const handler = new RequestFeedCollectionHandler(feeds, queue);
  return { actor, feeds, queue, handler };
}

describe("RequestFeedCollectionHandler", () => {
  it("adds the feed of the actor to the collection queue", async () => {
    const { actor, feeds, queue, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: actor.id,
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id });

    assert(result.isOk);
    expect(queue.added).toEqual([{ feedId: feed.id }]);
  });

  it("returns FeedNotFoundError for a missing feed and adds nothing", async () => {
    const { actor, queue, handler } = setup();

    const result = await handler.execute({ actor, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.added).toEqual([]);
  });

  it("returns FeedNotFoundError for a feed of another actor and adds nothing", async () => {
    const { actor, feeds, queue, handler } = setup();
    const feed = unwrap(
      Feed.create({
        now: new Date(),
        id: generateId(),
        ownerId: generateId<UserId>(),
        sourceKey: "djinni",
        settings: GO_SETTINGS,
      }),
    );
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(queue.added).toEqual([]);
  });
});
