import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/lib/result";
import {
  VacancyDescription,
  type VacancyId,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import {
  INITIAL_STATUS,
  InvalidVacancyDescriptionError,
  sanitizeDescription,
  VacancyAlreadyExistsError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";
import { type CreateVacancyCommand, CreateVacancyHandler } from "./create-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new CreateVacancyHandler(db);
  const findVacancy = async (id: VacancyId) => {
    const [row] = await db.select().from(vacancies).where(eq(vacancies.id, id));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

describe("CreateVacancyHandler", () => {
  it("saves a new vacancy, returns it and keeps the others", async () => {
    const { actor, handler, findVacancy } = await setup();
    const existingVacancy = await seedVacancy(db, { ownerId: actor.id });

    const cmd = {
      ownerId: actor.id,
      url: VacancyUrl.decode("https://example.com/jobs/new"),
      position: VacancyPosition.decode("R&D Engineer, C++ <senior>"),
      description: VacancyDescription.decode('<p class="lead">text<script>alert(1)</script></p>'),
    } satisfies CreateVacancyCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const savedVacancy = await findVacancy(result.value.id);
    assert(savedVacancy);

    const expectedVacancy: SelectVacancy = {
      id: savedVacancy.id,
      ownerId: cmd.ownerId,
      url: cmd.url,
      position: cmd.position,
      description: unwrap(sanitizeDescription(cmd.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    };

    expect(savedVacancy).toEqual(expectedVacancy);
    expect(await findVacancy(existingVacancy.id)).toEqual(existingVacancy);
    expect(await db.$count(vacancies)).toBe(2);
    expect(result.value).toEqual(toVacancy(expectedVacancy));
  });

  it("saves a vacancy with a url that another user already has", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const cmd = {
      ownerId: actor.id,
      url: strangerVacancy.url,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    } satisfies CreateVacancyCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const savedVacancy = await findVacancy(result.value.id);
    assert(savedVacancy);

    const expectedVacancy: SelectVacancy = {
      id: savedVacancy.id,
      ownerId: cmd.ownerId,
      url: cmd.url,
      position: cmd.position,
      description: unwrap(sanitizeDescription(cmd.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    };

    expect(savedVacancy).toEqual(expectedVacancy);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(2);
    expect(result.value).toEqual(toVacancy(expectedVacancy));
  });

  it("returns VacancyAlreadyExistsError for a url that the user already has and changes nothing", async () => {
    const { actor, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, {
      ownerId: actor.id,
      position: VacancyPosition.decode("Old position"),
      description: VacancyDescription.decode("<p>Old description</p>"),
      status: "applied",
    });

    const result = await handler.execute({
      ownerId: actor.id,
      url: vacancy.url,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyAlreadyExistsError);
    expect(await findVacancy(vacancy.id)).toEqual(vacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });

  it("saves the vacancy of the first of two simultaneous requests and returns VacancyAlreadyExistsError for the second", async () => {
    const { actor, handler, findVacancy } = await setup();

    const cmd = {
      ownerId: actor.id,
      url: VacancyUrl.decode("https://example.com/jobs/new"),
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<p>New description</p>"),
    } satisfies CreateVacancyCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(cmd),
      () => handler.execute(cmd),
    ]);

    assert(first.isOk);
    assert(!second.isOk);
    expect(second.error).toBeInstanceOf(VacancyAlreadyExistsError);

    const savedVacancy = await findVacancy(first.value.id);
    assert(savedVacancy);

    const expectedVacancy: SelectVacancy = {
      id: savedVacancy.id,
      ownerId: cmd.ownerId,
      url: cmd.url,
      position: cmd.position,
      description: unwrap(sanitizeDescription(cmd.description)),
      status: INITIAL_STATUS,
      createdAt: savedVacancy.createdAt,
      updatedAt: savedVacancy.updatedAt,
    };

    expect(savedVacancy).toEqual(expectedVacancy);
    expect(first.value).toEqual(toVacancy(expectedVacancy));
    expect(await db.$count(vacancies)).toBe(1);
  });

  it("returns InvalidVacancyDescriptionError for a description without content and saves nothing", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({
      ownerId: actor.id,
      url: VacancyUrl.decode("https://example.com/jobs/new"),
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<!-- empty -->"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyDescriptionError);
    expect(await db.$count(vacancies)).toBe(0);
  });
});
