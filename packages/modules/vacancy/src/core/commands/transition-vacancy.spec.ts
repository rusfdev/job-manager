import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import type { VacancyId } from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import {
  InvalidVacancyTransitionError,
  TRANSITION_RULES,
  transitionStatus,
  VacancyNotFoundError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";
import { type TransitionVacancyCommand, TransitionVacancyHandler } from "./transition-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new TransitionVacancyHandler(db);
  const findVacancy = async (id: VacancyId) => {
    const [row] = await db.select().from(vacancies).where(eq(vacancies.id, id));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

describe("TransitionVacancyHandler", () => {
  it("changes the status of only the given vacancy and returns it", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const [status] = TRANSITION_RULES.apply.from;
    const vacancy = await seedVacancy(db, { ownerId: actor.id, status });
    const secondVacancy = await seedVacancy(db, { ownerId: actor.id, status });
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id, status });

    const cmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      transition: "apply",
    } satisfies TransitionVacancyCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const updatedVacancy = await findVacancy(vacancy.id);
    assert(updatedVacancy);

    const expectedVacancy: SelectVacancy = {
      ...vacancy,
      updatedAt: updatedVacancy.updatedAt,
      status: unwrap(transitionStatus(status, cmd.transition)),
    };

    expect(updatedVacancy).toEqual(expectedVacancy);
    expect(await findVacancy(secondVacancy.id)).toEqual(secondVacancy);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(3);
    expect(result.value).toEqual(toVacancy(expectedVacancy));
  });

  it("changes the status by the first of two simultaneous transitions and returns InvalidVacancyTransitionError for the second", async () => {
    const { actor, handler, findVacancy } = await setup();
    const [status] = TRANSITION_RULES.apply.from;
    const vacancy = await seedVacancy(db, { ownerId: actor.id, status });

    const cmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      transition: "apply",
    } satisfies TransitionVacancyCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(cmd),
      () => handler.execute(cmd),
    ]);

    assert(first.isOk);
    assert(!second.isOk);
    expect(second.error).toBeInstanceOf(InvalidVacancyTransitionError);

    const updatedVacancy = await findVacancy(vacancy.id);
    assert(updatedVacancy);

    const expectedVacancy: SelectVacancy = {
      ...vacancy,
      updatedAt: updatedVacancy.updatedAt,
      status: unwrap(transitionStatus(status, cmd.transition)),
    };

    expect(updatedVacancy).toEqual(expectedVacancy);
    expect(first.value).toEqual(toVacancy(expectedVacancy));
    expect(await db.$count(vacancies)).toBe(1);
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: generateId<VacancyId>(),
      transition: "apply",
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("returns VacancyNotFoundError for a vacancy of another user and changes nothing", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const strangerVacancy = await seedVacancy(db, {
      ownerId: stranger.id,
      status: TRANSITION_RULES.apply.from[0],
    });

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: strangerVacancy.id,
      transition: "apply",
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });

  it("returns InvalidVacancyTransitionError for a repeated transition and changes nothing", async () => {
    const { actor, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, {
      ownerId: actor.id,
      status: TRANSITION_RULES.apply.to,
    });

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: vacancy.id,
      transition: "apply",
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
    expect(await findVacancy(vacancy.id)).toEqual(vacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });
});
