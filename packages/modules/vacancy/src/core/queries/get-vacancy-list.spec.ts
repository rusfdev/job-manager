import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PAGINATION_LIMIT,
  PaginationLimit,
  VacancyId,
  type VacancyList,
} from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";
import { GetVacancyListHandler } from "./get-vacancy-list.js";

function createOrderedId(order: number): VacancyId {
  return VacancyId.parse(`01900000-0000-7000-8000-${String(order).padStart(12, "0")}`);
}

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new GetVacancyListHandler(db);
  return { actor, stranger, handler };
}

describe("GetVacancyListHandler", () => {
  it("returns only the vacancies of the user, newest first", async () => {
    const { actor, stranger, handler } = await setup();
    const middleVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(2) });
    const newestVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(3) });
    const oldestVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(1) });
    await seedVacancy(db, { ownerId: stranger.id });

    const list = await handler.execute({ ownerId: actor.id });

    expect(list).toEqual({
      items: [toVacancy(newestVacancy), toVacancy(middleVacancy), toVacancy(oldestVacancy)],
      nextCursor: null,
    } satisfies VacancyList);
    expect(await db.$count(vacancies)).toBe(4);
  });

  it("returns only the vacancies with the given status", async () => {
    const { actor, handler } = await setup();
    const appliedVacancy = await seedVacancy(db, { ownerId: actor.id, status: "applied" });
    await seedVacancy(db, { ownerId: actor.id, status: "new" });

    const list = await handler.execute({ ownerId: actor.id, status: "applied" });

    expect(list).toEqual({
      items: [toVacancy(appliedVacancy)],
      nextCursor: null,
    } satisfies VacancyList);
    expect(await db.$count(vacancies)).toBe(2);
  });

  it("returns every vacancy once when the pages are read by the cursor", async () => {
    const { actor, handler } = await setup();
    const oldestVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(1) });
    const middleVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(2) });
    const newestVacancy = await seedVacancy(db, { ownerId: actor.id, id: createOrderedId(3) });
    const limit = PaginationLimit.decode(2);

    const firstPage = await handler.execute({ ownerId: actor.id, limit });
    const secondPage = await handler.execute({
      ownerId: actor.id,
      limit,
      cursor: middleVacancy.id,
    });

    expect(firstPage).toEqual({
      items: [toVacancy(newestVacancy), toVacancy(middleVacancy)],
      nextCursor: middleVacancy.id,
    } satisfies VacancyList);
    expect(secondPage).toEqual({
      items: [toVacancy(oldestVacancy)],
      nextCursor: null,
    } satisfies VacancyList);
    expect(await db.$count(vacancies)).toBe(3);
  });

  it("cuts the list at DEFAULT_PAGINATION_LIMIT when no limit is given", async () => {
    const { actor, handler } = await setup();
    const [, ...newerVacancies] = await Promise.all(
      Array.from({ length: DEFAULT_PAGINATION_LIMIT + 1 }, (_, order) =>
        seedVacancy(db, { ownerId: actor.id, id: createOrderedId(order) }),
      ),
    );
    const [lastVacancy] = newerVacancies;
    assert(lastVacancy);

    const list = await handler.execute({ ownerId: actor.id });

    expect(list).toEqual({
      items: newerVacancies.toReversed().map((vacancy) => toVacancy(vacancy)),
      nextCursor: lastVacancy.id,
    } satisfies VacancyList);
    expect(await db.$count(vacancies)).toBe(DEFAULT_PAGINATION_LIMIT + 1);
  });
});
