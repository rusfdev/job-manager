import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { VacancyDescription, VacancyPosition, VacancyUrl, Version } from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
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
  const owner = await seedUser(db);
  const handler = new ImportVacanciesHandler(new VacancyRepository(db));
  const findAllSaved = async () => new Set(await db.select().from(vacancies));
  return { ownerId: owner.id, handler, findAllSaved };
}

describe("ImportVacanciesHandler", () => {
  it("saves new vacancies of the owner with sanitized descriptions", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const rustPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode('<p class="lead">Remote team</p>'),
    };
    const goPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({ ownerId, posts: [rustPost, goPost] });

    expect(result).toEqual({ created: 2, rejected: 0 } satisfies ImportVacanciesResult);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        {
          id: expect.any(String),
          ownerId,
          url: rustPost.url,
          position: rustPost.position,
          description: VacancyDescription.decode("<p>Remote team</p>"),
          status: "new",
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
        {
          id: expect.any(String),
          ownerId,
          ...goPost,
          status: "new",
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("keeps a vacancy that already exists and saves the rest", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const existingVacancy = await seedVacancy(db, {
      ownerId,
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Old position"),
      description: VacancyDescription.decode("<p>Old description</p>"),
      status: "applied",
    });
    const repeatedPost: ImportVacancyPost = {
      url: existingVacancy.url,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    };
    const newPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({ ownerId, posts: [repeatedPost, newPost] });

    expect(result).toEqual({ created: 1, rejected: 0 } satisfies ImportVacanciesResult);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        existingVacancy,
        {
          id: expect.any(String),
          ownerId,
          ...newPost,
          status: "new",
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("saves one vacancy for a post repeated in one import", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const post: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<p>Remote team</p>"),
    };

    const result = await handler.execute({ ownerId, posts: [post, post] });

    expect(result).toEqual({ created: 1, rejected: 0 } satisfies ImportVacanciesResult);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        {
          id: expect.any(String),
          ownerId,
          ...post,
          status: "new",
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("rejects an invalid post and saves the rest", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const invalidPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<script>alert(1)</script>"),
    };
    const validPost: ImportVacancyPost = {
      url: VacancyUrl.decode("https://example.com/jobs/go"),
      position: VacancyPosition.decode("Go Developer"),
      description: VacancyDescription.decode("<p>Office in Kyiv</p>"),
    };

    const result = await handler.execute({ ownerId, posts: [invalidPost, validPost] });

    expect(result).toEqual({ created: 1, rejected: 1 } satisfies ImportVacanciesResult);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        {
          id: expect.any(String),
          ownerId,
          ...validPost,
          status: "new",
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("saves nothing for an empty list of posts", async () => {
    const { ownerId, handler, findAllSaved } = await setup();

    const result = await handler.execute({ ownerId, posts: [] });

    expect(result).toEqual({ created: 0, rejected: 0 } satisfies ImportVacanciesResult);
    expect(await findAllSaved()).toEqual(new Set());
  });
});
