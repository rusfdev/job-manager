import { eq } from "drizzle-orm";
import { assert, beforeAll, describe, expect, it, vi } from "vitest";
import { VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import { type Database, vacancies as vacanciesTable } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { InvalidVacancyPostError } from "../domain/errors/invalid-vacancy-post-error.js";
import { VacancyAlreadyExistsError } from "../errors/vacancy-already-exists-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { CreateVacancyHandler } from "./create-vacancy.js";

const POST = {
  url: VacancyUrl.parse("https://example.com/jobs/1"),
  position: VacancyPosition.parse("Rust Developer"),
  description: VacancyDescription.parse('<p class="lead">Remote team</p>'),
};

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const vacancies = new VacancyRepository(db);
  const handler = new CreateVacancyHandler(vacancies);
  const countStored = () => db.$count(vacanciesTable, eq(vacanciesTable.ownerId, ownerId));
  return { ownerId, vacancies, handler, countStored };
}

describe("CreateVacancyHandler", () => {
  it("saves a new vacancy of the actor with a sanitized description and returns its id", async () => {
    const { ownerId, vacancies, handler } = await setup();

    const result = await handler.execute({ ...POST, ownerId });

    assert(result.isOk);
    const stored = await vacancies.findById(result.value);
    assert(stored);
    expect(stored.ownerId).toBe(ownerId);
    expect(stored.status).toBe("new");
    expect(stored.post.url).toBe("https://example.com/jobs/1");
    expect(stored.post.position).toBe("Rust Developer");
    expect(stored.post.description).toBe("<p>Remote team</p>");
  });

  it("saves a vacancy with a url that another actor already has", async () => {
    const { ownerId, handler, countStored } = await setup();
    await handler.execute({ ...POST, ownerId: await createTestUser(db) });

    const result = await handler.execute({ ...POST, ownerId });

    expect(result.isOk).toBe(true);
    expect(await countStored()).toBe(1);
  });
});

describe("CreateVacancyHandler errors", () => {
  it("returns VacancyAlreadyExistsError for a url the actor already has and saves nothing", async () => {
    const { ownerId, handler, countStored } = await setup();
    await handler.execute({ ...POST, ownerId });

    const result = await handler.execute({ ...POST, ownerId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyAlreadyExistsError);
    expect(await countStored()).toBe(1);
  });

  it("returns VacancyAlreadyExistsError when the same url is saved after the check", async () => {
    const { ownerId, vacancies, handler, countStored } = await setup();
    await handler.execute({ ...POST, ownerId });
    vi.spyOn(vacancies, "existsByOwnerAndUrl").mockResolvedValueOnce(false);

    const result = await handler.execute({ ...POST, ownerId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyAlreadyExistsError);
    expect(await countStored()).toBe(1);
  });

  it("returns InvalidVacancyPostError for a description without content and saves nothing", async () => {
    const { ownerId, handler, countStored } = await setup();

    const result = await handler.execute({
      ...POST,
      ownerId,
      description: VacancyDescription.parse("<script>alert(1)</script>"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyPostError);
    expect(await countStored()).toBe(0);
  });
});
