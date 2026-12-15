import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import { createActor } from "../../__tests__/actor.fixture.js";
import { createDjinniFeed } from "../../__tests__/feed.fixture.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { DeleteFeedHandler } from "./delete-feed.js";

function setup() {
  const actor = createActor();
  const feeds = new InMemoryFeedRepository();
  const handler = new DeleteFeedHandler(feeds);
  return { actor, feeds, handler };
}

describe("DeleteFeedHandler", () => {
  it("deletes the feed of the actor", async () => {
    const { actor, feeds, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id });
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
    });

    const deletedFeed = await feeds.findById(feed.id);

    assert(result.isOk);
    expect(deletedFeed).toBeNull();
  });

  it("returns FeedNotFoundError for a feed of another actor and keeps the feed", async () => {
    const { actor, feeds, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id });
    await feeds.save(feed);

    const result = await handler.execute({
      actor: createActor(),
      feedId: feed.id,
    });

    const keptFeed = await feeds.findById(feed.id);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(keptFeed).not.toBeNull();
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = setup();

    const result = await handler.execute({
      actor,
      feedId: generateId(),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });
});
