import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { VacancyId } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { DeleteVacancyHandler } from "./delete-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  const handler = new DeleteVacancyHandler(new VacancyRepository(db));
  return { ownerId: owner.id, handler };
}

describe("DeleteVacancyHandler", () => {
  it("deletes only the given vacancy", async () => {
    const { ownerId, handler } = await setup();
    const anotherVacancy = await seedVacancy(db, { ownerId });
    const vacancy = await seedVacancy(db, { ownerId });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(result.isOk);
    expect(await db.select().from(vacancies)).toEqual([anotherVacancy]);
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { ownerId, handler } = await setup();
    const vacancyId = generateId<VacancyId>();

    const result = await handler.execute({ ownerId, vacancyId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
  });

  it("returns VacancyNotFoundError for a vacancy of another user and keeps it", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const vacancy = await seedVacancy(db, { ownerId: anotherOwner.id });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.select().from(vacancies)).toEqual([vacancy]);
  });
});
