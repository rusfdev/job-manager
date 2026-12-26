import { DrizzleModule } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { DrizzleQueryError } from "drizzle-orm";
import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { err, ok } from "@job-manager/lib/result";
import {
  DjinniSettings,
  FeedInterval,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
  Version,
} from "@job-manager/contract";
import {
  type Database,
  database,
  feeds,
  type SelectFeed,
  type SelectVacancy,
  vacancies,
} from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { ImportVacanciesHandler, VacancyCoreModule } from "@job-manager/vacancy";
import { createCollector } from "../__tests__/create-collector.js";
import { seedFeed } from "../__tests__/seed-feed.js";
import { SourceFailedError } from "../errors/source-failed-error.js";
import { FeedRepository } from "../repositories/feed-repository.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import type { ParsedPost, SourceCollector } from "../sources/source-collector.js";
import { CollectFeedHandler, type CollectFeedResult } from "./collect-feed.js";

type CollectedValue = Extract<CollectFeedResult, { isOk: true }>["value"];

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

async function setup({ importDatabase = db } = {}) {
  const owner = await seedUser(db);
  const module = await Test.createTestingModule({
    imports: [DrizzleModule.forRoot({ db: importDatabase }), VacancyCoreModule],
  }).compile();
  const collect = vi.fn<SourceCollector<"djinni">["collect"]>();
  const sources = new SourceCollectorRegistry();
  sources.register(createCollector("djinni", collect));
  const handler = new CollectFeedHandler(
    new FeedRepository(db),
    sources,
    module.get(ImportVacanciesHandler),
  );
  return { ownerId: owner.id, collect, handler };
}

describe("CollectFeedHandler", () => {
  it("imports the collected posts for the owner and schedules the next collection", async () => {
    const { ownerId, collect, handler } = await setup();
    const now = new Date("2026-01-01T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"], now });
    const settings = DjinniSettings.decode({ keywords: ["rust"] });
    const { signal } = new AbortController();
    const post: ParsedPost = {
      url: VacancyUrl.decode("https://djinni.co/jobs/1-rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<p>Remote team</p>"),
    };
    const postsWithoutContent: ParsedPost[] = [
      {
        url: VacancyUrl.decode("https://djinni.co/jobs/2-rust"),
        position: VacancyPosition.decode("Rust Lead"),
        description: VacancyDescription.decode("<script>alert(1)</script>"),
      },
      {
        url: VacancyUrl.decode("https://djinni.co/jobs/3-rust"),
        position: VacancyPosition.decode("Rust Architect"),
        description: VacancyDescription.decode("<style>p {}</style>"),
      },
    ];
    const feed = await seedFeed(db, {
      ownerId,
      settings,
      interval: FeedInterval.enum["15m"],
      lastCollectedAt: new Date("2026-01-01T10:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
      version: Version.decode(1),
    });
    collect.mockResolvedValue(
      ok({
        posts: [post, ...postsWithoutContent],
        rejected: [
          { data: { title: "No link" }, reason: "invalid" },
          { data: { title: "No description" }, reason: "invalid" },
          { data: { title: "No content" }, reason: "invalid" },
          { data: { title: "No title" }, reason: "invalid" },
        ],
      }),
    );

    const result = await handler.execute({ feedId: feed.id, signal });

    assert(result.isOk);
    expect(result.value).toEqual({
      skipped: false,
      found: 3,
      created: 1,
      rejected: 6,
    } satisfies CollectedValue);
    expect(collect.mock.calls).toEqual([[settings, signal]]);
    expect(await db.select().from(vacancies)).toEqual([
      {
        id: expect.any(String),
        ownerId,
        ...post,
        status: "new",
        version: Version.decode(1),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectVacancy[]);
    expect(await db.select().from(feeds)).toEqual([
      {
        ...feed,
        lastCollectedAt: now,
        nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
        version: Version.decode(2),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectFeed[]);
  });

  it("skips a missing feed", async () => {
    const { collect, handler } = await setup();

    const result = await handler.execute({ feedId: generateId() });

    assert(result.isOk);
    expect(result.value).toEqual({ skipped: true } satisfies CollectedValue);
    expect(collect).not.toHaveBeenCalled();
  });

  it("returns the error of the source and schedules the next collection", async () => {
    const { ownerId, collect, handler } = await setup();
    const now = new Date("2026-01-01T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"], now });
    const error = new SourceFailedError();
    const feed = await seedFeed(db, {
      ownerId,
      interval: FeedInterval.enum["15m"],
      lastCollectedAt: new Date("2026-01-01T10:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
      version: Version.decode(1),
    });
    collect.mockResolvedValue(err(error));

    const result = await handler.execute({ feedId: feed.id });

    assert(!result.isOk);
    expect(result.error).toBe(error);
    expect(await db.select().from(vacancies)).toEqual([]);
    expect(await db.select().from(feeds)).toEqual([
      {
        ...feed,
        lastCollectedAt: now,
        nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
        version: Version.decode(2),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectFeed[]);
  });

  it("rethrows an unexpected error of the source and schedules the next collection", async () => {
    const { ownerId, collect, handler } = await setup();
    const now = new Date("2026-01-01T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"], now });
    const error = new Error("Unexpected source error");
    const feed = await seedFeed(db, {
      ownerId,
      interval: FeedInterval.enum["15m"],
      lastCollectedAt: new Date("2026-01-01T10:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
      version: Version.decode(1),
    });
    collect.mockRejectedValue(error);

    await expect(handler.execute({ feedId: feed.id })).rejects.toBe(error);

    expect(await db.select().from(feeds)).toEqual([
      {
        ...feed,
        lastCollectedAt: now,
        nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
        version: Version.decode(2),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectFeed[]);
  });

  it("rethrows an error of the import and schedules the next collection", async () => {
    const closedDatabase = database({ url: "postgres://closed.invalid/closed" });
    await closedDatabase.$client.end();
    const { ownerId, collect, handler } = await setup({ importDatabase: closedDatabase });
    const now = new Date("2026-01-01T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"], now });
    const post: ParsedPost = {
      url: VacancyUrl.decode("https://djinni.co/jobs/1-rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<p>Remote team</p>"),
    };
    const feed = await seedFeed(db, {
      ownerId,
      interval: FeedInterval.enum["15m"],
      lastCollectedAt: new Date("2026-01-01T10:00:00Z"),
      nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
      version: Version.decode(1),
    });
    collect.mockResolvedValue(ok({ posts: [post], rejected: [] }));

    await expect(handler.execute({ feedId: feed.id })).rejects.toBeInstanceOf(DrizzleQueryError);

    expect(await db.select().from(feeds)).toEqual([
      {
        ...feed,
        lastCollectedAt: now,
        nextCollectionAt: new Date("2026-01-01T12:15:00Z"),
        version: Version.decode(2),
        updatedAt: expect.any(Date),
      },
    ] satisfies SelectFeed[]);
  });
});
