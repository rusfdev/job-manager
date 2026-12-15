import { assert, describe, expect, it, vi } from "vitest";
import { DEFAULT_FEED_INTERVAL, FeedInterval } from "@job-manager/contracts/feeds";
import { createActor } from "../../__tests__/actor.fixture.js";
import {
  createDjinniSettings,
  createRawDjinniSettings,
} from "../../__tests__/djinni-settings.fixture.js";
import { createDjinniFeed } from "../../__tests__/feed.fixture.js";
import { InMemoryFeedRepository } from "../../__tests__/in-memory-feed.repository.js";
import { createDjinniSource } from "../../__tests__/source.fixture.js";
import { FeedAlreadyExistsError } from "../errors/feed-already-exists.error.js";
import { InvalidFeedSettingsError } from "../errors/invalid-feed-settings.error.js";
import { UnknownSourceError } from "../errors/unknown-source.error.js";
import { SourceRegistry } from "../source-registry.js";
import { type CreateFeedCommand, CreateFeedHandler } from "./create-feed.js";

type Schedule = Pick<CreateFeedCommand, "interval" | "active">;

const SCHEDULES: { name: string; schedule: Schedule; expected: Required<Schedule> }[] = [
  {
    name: "the given interval and active",
    schedule: { interval: FeedInterval.enum["15m"], active: false },
    expected: { interval: FeedInterval.enum["15m"], active: false },
  },
  {
    name: "the default interval and an active feed when they are omitted",
    schedule: {},
    expected: { interval: DEFAULT_FEED_INTERVAL, active: true },
  },
];

function setup() {
  const actor = createActor();
  const feeds = new InMemoryFeedRepository();
  const sources = new SourceRegistry();
  const handler = new CreateFeedHandler(feeds, sources);
  return { actor, feeds, sources, handler };
}

describe("CreateFeedHandler", () => {
  it("saves the feed of the actor with the given settings and returns its id", async () => {
    const { actor, feeds, sources, handler } = setup();
    sources.register(createDjinniSource());

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: createRawDjinniSettings(),
    });

    assert(result.isOk);
    const createdFeed = await feeds.findById(result.value);

    assert(createdFeed);
    expect(createdFeed.ownerId).toBe(actor.id);
    expect(createdFeed.sourceKey).toBe("djinni");
    expect(createdFeed.settings).toEqual(createDjinniSettings());
  });

  it.each(SCHEDULES)("saves $name", async ({ schedule, expected }) => {
    const { actor, feeds, sources, handler } = setup();
    sources.register(createDjinniSource());

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: createRawDjinniSettings(),
      ...schedule,
    });

    assert(result.isOk);
    const createdFeed = await feeds.findById(result.value);

    assert(createdFeed);
    expect(createdFeed.interval).toBe(expected.interval);
    expect(createdFeed.active).toBe(expected.active);
  });

  it("returns InvalidFeedSettingsError for invalid settings and saves nothing", async () => {
    const { actor, feeds, sources, handler } = setup();
    sources.register(createDjinniSource());
    const save = vi.spyOn(feeds, "save");

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: { ...createRawDjinniSettings(), keywords: [] },
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidFeedSettingsError);
    expect(save).not.toHaveBeenCalled();
  });

  it("returns UnknownSourceError for a source without an implementation and saves nothing", async () => {
    const { actor, feeds, handler } = setup();
    const save = vi.spyOn(feeds, "save");

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: createRawDjinniSettings(),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
    expect(save).not.toHaveBeenCalled();
  });

  it("returns FeedAlreadyExistsError for settings equal to a feed the actor already has", async () => {
    const { actor, feeds, sources, handler } = setup();
    sources.register(createDjinniSource());
    await feeds.save(
      createDjinniFeed({
        ownerId: actor.id,
        settings: createDjinniSettings({ keywords: ["go", "rust"] }),
      }),
    );

    const result = await handler.execute({
      actor,
      sourceKey: "djinni",
      settings: createRawDjinniSettings({ keywords: ["rust", "go", "go"] }),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(FeedAlreadyExistsError);
  });
});
