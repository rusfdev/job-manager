import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib";
import { type FeedId, FeedInterval } from "@job-manager/contracts/feeds";
import { createActor } from "../../__tests__/actor.fixture.js";
import {
  createDjinniSettings,
  createRawDjinniSettings,
} from "../../__tests__/djinni-settings.fixture.js";
import { createDjinniFeed, createTelegramFeed } from "../../__tests__/feed.fixture.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import type { FeedSnapshot } from "../../domain/feed.aggregate.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { InvalidFeedSettingsError } from "../errors/invalid-feed-settings.error.js";
import { type UpdateFeedCommand, UpdateFeedHandler } from "./update-feed.js";

type FeedState = Pick<FeedSnapshot, "settings" | "interval" | "active">;

const STATE = {
  settings: createDjinniSettings(),
  interval: FeedInterval.enum["6h"],
  active: true,
} satisfies FeedState;

const CHANGES: {
  field: string;
  changes: Pick<UpdateFeedCommand, "settings" | "interval" | "active">;
  expected: FeedState;
}[] = [
  {
    field: "settings",
    changes: { settings: createRawDjinniSettings({ keywords: ["kotlin"] }) },
    expected: { ...STATE, settings: createDjinniSettings({ keywords: ["kotlin"] }) },
  },
  {
    field: "interval",
    changes: { interval: FeedInterval.enum["15m"] },
    expected: { ...STATE, interval: FeedInterval.enum["15m"] },
  },
  {
    field: "active",
    changes: { active: false },
    expected: { ...STATE, active: false },
  },
];

function setup() {
  const actor = createActor();
  const feeds = new InMemoryFeedRepository();
  const handler = new UpdateFeedHandler(feeds);
  return { actor, feeds, handler };
}

async function stateOf(feeds: InMemoryFeedRepository, id: FeedId): Promise<FeedState> {
  const feed = await feeds.findById(id);
  assert(feed);
  return { settings: feed.settings, interval: feed.interval, active: feed.active };
}

describe("UpdateFeedHandler", () => {
  it.each(CHANGES)("changes only the $field of the feed", async ({ changes, expected }) => {
    const { actor, feeds, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id, ...STATE });
    await feeds.save(feed);

    const result = await handler.execute({ actor, feedId: feed.id, ...changes });

    const updatedState = await stateOf(feeds, feed.id);

    assert(result.isOk);
    expect(updatedState).toEqual(expected);
  });

  it("returns InvalidFeedSettingsError for invalid settings and keeps the feed", async () => {
    const { actor, feeds, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id, ...STATE });
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
      settings: { ...createRawDjinniSettings(), keywords: [] },
      active: false,
    });

    const keptState = await stateOf(feeds, feed.id);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(keptState).toEqual(STATE);
  });

  it("validates the settings against the source of the feed", async () => {
    const { actor, feeds, handler } = setup();
    const feed = createTelegramFeed({ ownerId: actor.id });
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
      settings: createRawDjinniSettings(),
    });

    const keptState = await stateOf(feeds, feed.id);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(keptState.settings).toEqual(feed.settings);
  });

  it("returns FeedAlreadyExistsError for settings equal to another feed of the actor and keeps the feed", async () => {
    const { actor, feeds, handler } = setup();
    const otherFeed = createDjinniFeed({
      ownerId: actor.id,
      settings: createDjinniSettings({ keywords: ["java", "kotlin"] }),
    });
    await feeds.save(otherFeed);
    const feed = createDjinniFeed({ ownerId: actor.id, ...STATE });
    await feeds.save(feed);

    const result = await handler.execute({
      actor,
      feedId: feed.id,
      settings: createRawDjinniSettings({ keywords: ["kotlin", "java", "java"] }),
    });

    const keptState = await stateOf(feeds, feed.id);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedAlreadyExistsError);
    expect(keptState).toEqual(STATE);
  });

  it("returns FeedNotFoundError for a feed of another actor and keeps the feed", async () => {
    const { actor, feeds, handler } = setup();
    const feed = createDjinniFeed({ ownerId: actor.id, ...STATE });
    await feeds.save(feed);

    const result = await handler.execute({ actor: createActor(), feedId: feed.id, active: false });

    const keptState = await stateOf(feeds, feed.id);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
    expect(keptState).toEqual(STATE);
  });

  it("returns FeedNotFoundError for a missing feed", async () => {
    const { actor, handler } = setup();

    const result = await handler.execute({ actor, feedId: generateId<FeedId>(), active: false });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedNotFoundError);
  });
});
