import { assert, describe, expect, it } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { type FeedId, SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { Feed } from "../../domain/feed.aggregate.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { DeleteFeedHandler } from "./delete-feed.js";

const GO_SETTINGS = SOURCE_SETTINGS["djinni"].raw.decode({ keywords: ["go"] });

function setup() {
  const actor: Actor = { id: generateId<UserId>() };
  const feeds = new InMemoryFeedRepository();
  const handler = new DeleteFeedHandler(feeds);
  return { actor, feeds, handler };
}

describe("DeleteFeedHandler", () => {
  it("deletes the feed of the actor", async () => {
    const { actor, feeds, handler } = setup();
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
    expect(await feeds.findById(feed.id)).toBeNull();
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = setup();

    const result = await handler.execute({ actor, feedId: generateId<FeedId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });

  it("returns FeedNotFoundError for a feed of another actor and keeps it", async () => {
    const { actor, feeds, handler } = setup();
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
    expect(await feeds.findById(feed.id)).not.toBeNull();
  });
});
