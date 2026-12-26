import { eq, sql } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import { type Vacancy, type VacancyId, VacancyStatus } from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import {
  InvalidVacancyTransitionError,
  TRANSITION_RULES,
  VacancyNotFoundError,
} from "../domain/vacancy.js";
import { TransitionVacancyHandler } from "./transition-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  const handler = new TransitionVacancyHandler(db);
  return { ownerId: owner.id, handler };
}

function findWaitingForLock() {
  return db
    .select({ pid: sql<number>`pid` })
    .from(sql`pg_stat_activity`)
    .where(sql`datname = current_database() and wait_event_type = 'Lock'`);
}

describe("TransitionVacancyHandler", () => {
  it("saves the new status of only the given vacancy and returns it", async () => {
    const { ownerId, handler } = await setup();
    const { from, to } = TRANSITION_RULES.apply;
    const createdAt = "2026-01-02T03:04:05.678Z";
    const anotherVacancy = await seedVacancy(db, { ownerId, status: from[0] });
    const vacancy = await seedVacancy(db, {
      ownerId,
      status: from[0],
      createdAt: new Date(createdAt),
    });

    const result = await handler.execute({
      ownerId,
      vacancyId: vacancy.id,
      transition: "apply",
    });

    assert(result.isOk);
    expect(result.value).toEqual({
      id: vacancy.id,
      url: vacancy.url,
      position: vacancy.position,
      description: vacancy.description,
      status: to,
      createdAt: IsoDateTime.decode(createdAt),
      updatedAt: expect.any(String),
    } satisfies Vacancy);
    expect(new Set(await db.select().from(vacancies))).toEqual(
      new Set<SelectVacancy>([
        anotherVacancy,
        {
          ...vacancy,
          status: to,
          updatedAt: new Date(result.value.updatedAt),
        },
      ]),
    );
  });

  it("checks the status saved by another transition made at the same time", async () => {
    const { ownerId, handler } = await setup();
    const { from, to } = TRANSITION_RULES.apply;
    assert(!from.includes(to));
    const vacancy = await seedVacancy(db, { ownerId, status: from[0] });

    const { pending } = await db.transaction(async (tx) => {
      await tx.update(vacancies).set({ status: to }).where(eq(vacancies.id, vacancy.id));
      const execution = handler.execute({ ownerId, vacancyId: vacancy.id, transition: "apply" });
      await vi.waitFor(async () => expect(await findWaitingForLock()).toHaveLength(1));
      return { pending: execution };
    });
    const result = await pending;

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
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
    const { from } = TRANSITION_RULES.apply;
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
    const { from } = TRANSITION_RULES.apply;
    const status = VacancyStatus.options.find((option) => !from.includes(option));
    assert(status);
    const vacancy = await seedVacancy(db, { ownerId, status });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id, transition: "apply" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
    expect(await db.select().from(vacancies)).toEqual([vacancy]);
  });
});
