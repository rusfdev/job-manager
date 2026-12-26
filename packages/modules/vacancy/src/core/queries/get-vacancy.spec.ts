import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { VacancyId } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { VacancyNotFoundError } from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";
import { GetVacancyHandler } from "./get-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new GetVacancyHandler(db);
  return { actor, stranger, handler };
}

describe("GetVacancyHandler", () => {
  it("returns the given vacancy", async () => {
    const { actor, handler } = await setup();
    await seedVacancy(db, { ownerId: actor.id });
    const vacancy = await seedVacancy(db, { ownerId: actor.id });
    await seedVacancy(db, { ownerId: actor.id });

    const result = await handler.execute({ ownerId: actor.id, vacancyId: vacancy.id });

    assert(result.isOk);
    expect(result.value).toEqual(toVacancy(vacancy));
    expect(await db.$count(vacancies)).toBe(3);
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: generateId<VacancyId>(),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("returns VacancyNotFoundError for a vacancy of another user", async () => {
    const { actor, stranger, handler } = await setup();
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, vacancyId: strangerVacancy.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.$count(vacancies)).toBe(1);
  });
});
