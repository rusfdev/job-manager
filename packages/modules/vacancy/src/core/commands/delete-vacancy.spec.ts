import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { VacancyId } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { VacancyNotFoundError } from "../domain/vacancy.js";
import { type DeleteVacancyCommand, DeleteVacancyHandler } from "./delete-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new DeleteVacancyHandler(db);
  const findVacancy = async (id: VacancyId) => {
    const [row] = await db.select().from(vacancies).where(eq(vacancies.id, id));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

describe("DeleteVacancyHandler", () => {
  it("deletes only the given vacancy", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });
    const secondVacancy = await seedVacancy(db, { ownerId: actor.id });
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, vacancyId: vacancy.id });

    assert(result.isOk);
    expect(await findVacancy(vacancy.id)).toBeUndefined();
    expect(await findVacancy(secondVacancy.id)).toEqual(secondVacancy);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(2);
  });

  it("deletes the vacancy by the first of two simultaneous requests and returns VacancyNotFoundError for the second", async () => {
    const { actor, handler } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });

    const cmd = { ownerId: actor.id, vacancyId: vacancy.id } satisfies DeleteVacancyCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(cmd),
      () => handler.execute(cmd),
    ]);

    assert(first.isOk);
    assert(!second.isOk);
    expect(second.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.$count(vacancies)).toBe(0);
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

  it("returns VacancyNotFoundError for a vacancy of another user and keeps it", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const result = await handler.execute({ ownerId: actor.id, vacancyId: strangerVacancy.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });
});
