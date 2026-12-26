import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type Vacancy,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import {
  INITIAL_STATUS,
  InvalidVacancyDescriptionError,
  VacancyAlreadyExistsError,
} from "../domain/vacancy.js";
import { CreateVacancyHandler } from "./create-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  const handler = new CreateVacancyHandler(db);
  const findAllSaved = async () => new Set(await db.select().from(vacancies));
  return { ownerId: owner.id, handler, findAllSaved };
}

describe("CreateVacancyHandler", () => {
  it("saves a new vacancy with a sanitized description and returns it", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const url = VacancyUrl.decode("https://example.com/jobs/new");
    const position = VacancyPosition.decode("R&D Engineer, C++ <senior>");
    const description = VacancyDescription.decode('<p class="lead">Remote team</p>');
    const sanitizedDescription = VacancyDescription.decode("<p>Remote team</p>");
    const anotherVacancy = await seedVacancy(db, {
      ownerId,
      url: VacancyUrl.decode("https://example.com/jobs/old"),
    });

    const result = await handler.execute({ ownerId, url, position, description });

    assert(result.isOk);
    expect(result.value).toEqual({
      id: expect.any(String),
      url,
      position,
      description: sanitizedDescription,
      status: INITIAL_STATUS,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    } satisfies Vacancy);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        anotherVacancy,
        {
          id: result.value.id,
          ownerId,
          url,
          position,
          description: sanitizedDescription,
          status: INITIAL_STATUS,
          createdAt: new Date(result.value.createdAt),
          updatedAt: new Date(result.value.updatedAt),
        },
      ]),
    );
  });

  it("saves a vacancy with a url that another user already has", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const url = VacancyUrl.decode("https://example.com/jobs/1");
    const position = VacancyPosition.decode("Rust Developer");
    const description = VacancyDescription.decode("<p>Remote team</p>");
    const anotherOwner = await seedUser(db);
    const vacancyOfAnotherOwner = await seedVacancy(db, { ownerId: anotherOwner.id, url });

    const result = await handler.execute({ ownerId, url, position, description });

    assert(result.isOk);
    expect(await findAllSaved()).toEqual(
      new Set<SelectVacancy>([
        vacancyOfAnotherOwner,
        {
          id: result.value.id,
          ownerId,
          url,
          position,
          description,
          status: INITIAL_STATUS,
          createdAt: new Date(result.value.createdAt),
          updatedAt: new Date(result.value.updatedAt),
        },
      ]),
    );
  });

  it("returns VacancyAlreadyExistsError for a url the owner already has and changes nothing", async () => {
    const { ownerId, handler, findAllSaved } = await setup();
    const url = VacancyUrl.decode("https://example.com/jobs/1");
    const vacancy = await seedVacancy(db, {
      ownerId,
      url,
      position: VacancyPosition.decode("Old position"),
      description: VacancyDescription.decode("<p>Old description</p>"),
    });

    const result = await handler.execute({
      ownerId,
      url,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyAlreadyExistsError);
    expect(await findAllSaved()).toEqual(new Set([vacancy]));
  });

  it("returns InvalidVacancyDescriptionError for a description without content and saves nothing", async () => {
    const { ownerId, handler, findAllSaved } = await setup();

    const result = await handler.execute({
      ownerId,
      url: VacancyUrl.decode("https://example.com/jobs/1"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<script>alert(1)</script>"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyDescriptionError);
    expect(await findAllSaved()).toEqual(new Set());
  });
});
