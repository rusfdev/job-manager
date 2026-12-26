import { and, eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/lib/result";
import {
  type UserId,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { INITIAL_STATUS, sanitizeDescription } from "../domain/vacancy.js";
import {
  ImportVacanciesHandler,
  type ImportVacanciesResult,
  type ImportVacancyPost,
} from "./import-vacancies.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new ImportVacanciesHandler(db);
  const findVacancy = async (ownerId: UserId, url: VacancyUrl) => {
    const [row] = await db
      .select()
      .from(vacancies)
      .where(and(eq(vacancies.ownerId, ownerId), eq(vacancies.url, url)));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

describe("ImportVacanciesHandler", () => {
  it("saves a new vacancy for every post", async () => {
    const { actor, handler, findVacancy } = await setup();
    const rustPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode('<p class="lead">text<script>alert(1)</script></p>'),
    };
    const goPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({ ownerId: actor.id, posts: [rustPost, goPost] });

    const rustVacancy = await findVacancy(actor.id, rustPost.url);
    assert(rustVacancy);
    const goVacancy = await findVacancy(actor.id, goPost.url);
    assert(goVacancy);

    expect(rustVacancy).toEqual({
      id: rustVacancy.id,
      ownerId: actor.id,
      url: rustPost.url,
      position: rustPost.position,
      description: unwrap(sanitizeDescription(rustPost.description)),
      status: INITIAL_STATUS,
      createdAt: rustVacancy.createdAt,
      updatedAt: rustVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(goVacancy).toEqual({
      id: goVacancy.id,
      ownerId: actor.id,
      url: goPost.url,
      position: goPost.position,
      description: unwrap(sanitizeDescription(goPost.description)),
      status: INITIAL_STATUS,
      createdAt: goVacancy.createdAt,
      updatedAt: goVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await db.$count(vacancies)).toBe(2);
    expect(result).toEqual({ created: 2, rejected: 0 } satisfies ImportVacanciesResult);
  });

  it("saves a post with a url that another user already has", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });
    const post: ImportVacancyPost = {
      url: strangerVacancy.url,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    };

    const result = await handler.execute({ ownerId: actor.id, posts: [post] });

    const savedVacancy = await findVacancy(actor.id, post.url);
    assert(savedVacancy);

    expect(savedVacancy).toEqual({
      id: savedVacancy.id,
      ownerId: actor.id,
      url: post.url,
      position: post.position,
      description: unwrap(sanitizeDescription(post.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await findVacancy(stranger.id, strangerVacancy.url)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(2);
    expect(result).toEqual({ created: 1, rejected: 0 } satisfies ImportVacanciesResult);
  });

  it("keeps a vacancy that already exists and saves the rest", async () => {
    const { actor, handler, findVacancy } = await setup();
    const existingVacancy = await seedVacancy(db, {
      ownerId: actor.id,
      position: VacancyPosition.decode("Old position"),
      description: VacancyDescription.decode("<p>Old description</p>"),
      status: "applied",
    });
    const newPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({
      ownerId: actor.id,
      posts: [
        {
          url: existingVacancy.url,
          position: VacancyPosition.decode("New position"),
          description: VacancyDescription.decode("<p>New description</p>"),
        },
        newPost,
      ],
    });

    const newVacancy = await findVacancy(actor.id, newPost.url);
    assert(newVacancy);

    expect(newVacancy).toEqual({
      id: newVacancy.id,
      ownerId: actor.id,
      url: newPost.url,
      position: newPost.position,
      description: unwrap(sanitizeDescription(newPost.description)),
      status: INITIAL_STATUS,
      createdAt: newVacancy.createdAt,
      updatedAt: newVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await findVacancy(actor.id, existingVacancy.url)).toEqual(existingVacancy);
    expect(await db.$count(vacancies)).toBe(2);
    expect(result).toEqual({ created: 1, rejected: 0 } satisfies ImportVacanciesResult);
  });

  it("saves only the first of two posts with the same url", async () => {
    const { actor, handler, findVacancy } = await setup();
    const firstPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("First position"),
      description: VacancyDescription.decode("<p>First description</p>"),
    };

    const result = await handler.execute({
      ownerId: actor.id,
      posts: [
        firstPost,
        {
          url: firstPost.url,
          position: VacancyPosition.decode("Second position"),
          description: VacancyDescription.decode("<p>Second description</p>"),
        },
      ],
    });

    const savedVacancy = await findVacancy(actor.id, firstPost.url);
    assert(savedVacancy);

    expect(savedVacancy).toEqual({
      id: savedVacancy.id,
      ownerId: actor.id,
      url: firstPost.url,
      position: firstPost.position,
      description: unwrap(sanitizeDescription(firstPost.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await db.$count(vacancies)).toBe(1);
    expect(result).toEqual({ created: 1, rejected: 0 } satisfies ImportVacanciesResult);
  });

  it("rejects a post with a description without content and saves the rest", async () => {
    const { actor, handler, findVacancy } = await setup();
    const validPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({
      ownerId: actor.id,
      posts: [
        {
          url: VacancyUrl.decode("https://example.com/jobs/rust"),
          position: VacancyPosition.decode("Rust Developer"),
          description: VacancyDescription.decode("<!-- empty -->"),
        },
        validPost,
      ],
    });

    const savedVacancy = await findVacancy(actor.id, validPost.url);
    assert(savedVacancy);

    expect(savedVacancy).toEqual({
      id: savedVacancy.id,
      ownerId: actor.id,
      url: validPost.url,
      position: validPost.position,
      description: unwrap(sanitizeDescription(validPost.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    } satisfies SelectVacancy);
    expect(await db.$count(vacancies)).toBe(1);
    expect(result).toEqual({ created: 1, rejected: 1 } satisfies ImportVacanciesResult);
  });

  it.each<{ name: string; posts: ImportVacancyPost[]; rejected: number }>([
    { name: "an empty list", posts: [], rejected: 0 },
    {
      name: "a list of only invalid posts",
      posts: [
        {
          url: VacancyUrl.decode("https://example.com/jobs/rust"),
          position: VacancyPosition.decode("Rust Developer"),
          description: VacancyDescription.decode("<!-- empty -->"),
        },
      ],
      rejected: 1,
    },
  ])("saves nothing for $name", async ({ posts, rejected }) => {
    const { actor, handler } = await setup();

    const result = await handler.execute({ ownerId: actor.id, posts });

    expect(result).toEqual({ created: 0, rejected } satisfies ImportVacanciesResult);
    expect(await db.$count(vacancies)).toBe(0);
  });
});
