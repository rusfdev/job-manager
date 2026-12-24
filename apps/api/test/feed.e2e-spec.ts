import { afterAll, describe, expect, it } from "vitest";
import type { FeedId } from "@job-manager/contract";
import { describeRoutes } from "./describe-routes.js";
import { startApi } from "./start-api.js";

const GO_SOURCE = { key: "djinni" as const, settings: { keywords: ["go"] } };
const TELEGRAM_SETTINGS = { foo: "foo", bar: "bar" };
const INVALID_ID = { id: "not-an-id" as FeedId };

const api = await startApi();
const { feed: feeds } = api.client;

afterAll(async () => {
  const { items } = await feeds.list({ limit: 100 });
  await Promise.all(items.map(({ id }) => feeds.delete({ id })));
  await api.close();
});

const createFeed = (active = false) => feeds.create({ source: GO_SOURCE, active });

const createFeedId = async () => {
  const { id } = await createFeed();
  return { id };
};

const createMissingId = async () => {
  const id = await createFeedId();
  await feeds.delete(id);
  return id;
};

describe("feed.list items", () => {
  it("answer 400 BAD_REQUEST to a malformed cursor", async () => {
    await api.expectError(feeds.list({ cursor: "not-an-id" as FeedId }), "BAD_REQUEST", 400);
  });

  it("are empty for a new user", async () => {
    expect(await feeds.list()).toEqual({
      items: [],
      nextCursor: null,
    });
  });

  it("are ten at most without a limit", async () => {
    await Promise.all(Array.from({ length: 11 }, () => createFeed()));

    const { items, nextCursor } = await feeds.list();

    expect(items).toHaveLength(10);
    expect(nextCursor).toBe(items.at(-1)?.id);
  });

  it.each([true, false])(
    "are only the matching feeds with the filter active=%s",
    async (active) => {
      const matching = await createFeed(active);
      const other = await createFeed(!active);

      const { items } = await feeds.list({ active });

      expect(items).toContainEqual(matching);
      expect(items).not.toContainEqual(other);
      expect(items.every((item) => item.active === active)).toBe(true);
    },
  );
});

describeRoutes(api, "feed", {
  list: {
    status: 200,
    success: async (client) => {
      const feed = await createFeed();
      const { items } = await client.feed.list();
      expect(items).toContainEqual(feed);
    },
    invalidInput: (client) => client.feed.list({ limit: 0 }),
  },
  get: {
    status: 200,
    success: async (client) => {
      const feed = await createFeed();
      expect(await client.feed.get({ id: feed.id })).toEqual(feed);
    },
    invalidInput: (client) => client.feed.get(INVALID_ID),
    notFound: async (client) => client.feed.get(await createMissingId()),
  },
  create: {
    status: 201,
    success: async (client) => {
      const feed = await client.feed.create({ source: GO_SOURCE, active: false });
      expect(feed).toMatchObject({ source: { ...GO_SOURCE, name: "Djinni" }, active: false });
    },
    invalidInput: (client) =>
      client.feed.create({ source: { key: "djinni", settings: { keywords: [] } } }),
    errors: {
      UNKNOWN_SOURCE: (client) =>
        client.feed.create({
          source: { key: "telegram", settings: TELEGRAM_SETTINGS },
          active: false,
        }),
    },
  },
  update: {
    status: 200,
    success: async (client) => {
      const { id, createdAt, updatedAt } = await createFeed();
      const feed = await client.feed.update({ id, interval: 15 });
      expect(feed).toMatchObject({ id, interval: 15, createdAt });
      expect(feed.updatedAt).not.toBe(updatedAt);
    },
    invalidInput: (client) => client.feed.update(INVALID_ID),
    notFound: async (client) => client.feed.update(await createMissingId()),
    errors: {
      INVALID_FEED_SETTINGS: async (client) =>
        client.feed.update({ ...(await createFeedId()), settings: TELEGRAM_SETTINGS }),
    },
  },
  delete: {
    status: 204,
    success: async (client) => {
      expect(await client.feed.delete(await createFeedId())).toBeUndefined();
    },
    invalidInput: (client) => client.feed.delete(INVALID_ID),
    notFound: async (client) => client.feed.delete(await createMissingId()),
  },
  collect: {
    status: 202,
    success: async (client) => {
      expect(await client.feed.collect(await createFeedId())).toBeUndefined();
    },
    invalidInput: (client) => client.feed.collect(INVALID_ID),
    notFound: async (client) => client.feed.collect(await createMissingId()),
  },
});

describeRoutes(api, "source", {
  list: {
    status: 200,
    success: async (client) => {
      expect(await client.source.list()).toEqual([{ key: "djinni", name: "Djinni" }]);
    },
  },
});
