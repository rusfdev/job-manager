import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { type VacancyId, VacancyStatus, Version } from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { InvalidVacancyTransitionError } from "../domain/errors/invalid-vacancy-transition-error.js";
import {
  VACANCY_TRANSITION_RULES,
  type VacancyTransitionRule,
} from "../domain/vacancy-transition-rules.js";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { TransitionVacancyHandler } from "./transition-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  const handler = new TransitionVacancyHandler(new VacancyRepository(db));
  return { ownerId: owner.id, handler };
}

describe("TransitionVacancyHandler", () => {
  it("saves the new status of only the given vacancy", async () => {
    const { ownerId, handler } = await setup();
    const { from, to } = VACANCY_TRANSITION_RULES.apply;
    const version = Version.decode(1);
    const anotherVacancy = await seedVacancy(db, { ownerId, status: from[0], version });
    const vacancy = await seedVacancy(db, { ownerId, status: from[0], version });

    const result = await handler.execute({
      ownerId,
      vacancyId: vacancy.id,
      transition: "apply",
    });

    assert(result.isOk);
    expect(new Set(await db.select().from(vacancies))).toEqual(
      new Set<SelectVacancy>([
        anotherVacancy,
        {
          ...vacancy,
          status: to,
          version: Version.decode(2),
          updatedAt: expect.any(Date),
        },
      ]),
    );
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { ownerId, handler } = await setup();
    const vacancyId = generateId<VacancyId>();

    const result = await handler.execute({ ownerId, vacancyId, transition: "apply" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
  });

  it("returns VacancyNotFoundError for a vacancy of another user and changes nothing", async () => {
    const { ownerId, handler } = await setup();
    const { from } = VACANCY_TRANSITION_RULES.apply;
    const anotherOwner = await seedUser(db);
    const vacancy = await seedVacancy(db, { ownerId: anotherOwner.id, status: from[0] });

    const result = await handler.execute({
      ownerId,
      vacancyId: vacancy.id,
      transition: "apply",
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.select().from(vacancies)).toEqual([vacancy]);
  });

  it("returns InvalidVacancyTransitionError for a disallowed transition and changes nothing", async () => {
    const { ownerId, handler } = await setup();
    const { from }: VacancyTransitionRule = VACANCY_TRANSITION_RULES.apply;
    const status = VacancyStatus.options.find((option) => !from.includes(option));
    assert(status);
    const vacancy = await seedVacancy(db, { ownerId, status });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id, transition: "apply" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
    expect(await db.select().from(vacancies)).toEqual([vacancy]);
  });
});
