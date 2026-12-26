import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PaginationLimit, VacancyId, VacancyList } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { toVacancyResponse } from "../mappers/vacancy-mapper.js";
import { GetVacancyListHandler } from "./get-vacancy-list.js";

const OLDEST_ID = VacancyId.parse("01900000-0000-7000-8000-000000000001");
const MIDDLE_ID = VacancyId.parse("01900000-0000-7000-8000-000000000002");
const NEWEST_ID = VacancyId.parse("01900000-0000-7000-8000-000000000003");

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new GetVacancyListHandler(db) };
}

describe("GetVacancyListHandler", () => {
  it("returns only the vacancies of the owner, newest first", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const middle = await seedVacancy(db, { ownerId, id: MIDDLE_ID });
    const newest = await seedVacancy(db, { ownerId, id: NEWEST_ID });
    const oldest = await seedVacancy(db, { ownerId, id: OLDEST_ID });
    await seedVacancy(db, { ownerId: anotherOwner.id });

    const list = await handler.execute({ ownerId });

    expect(list).toEqual(
      VacancyList.decode({
        items: [toVacancyResponse(newest), toVacancyResponse(middle), toVacancyResponse(oldest)],
        nextCursor: null,
      }),
    );
  });

  it("returns only the vacancies with the given status", async () => {
    const { ownerId, handler } = await setup();
    const status = "applied";
    const vacancy = await seedVacancy(db, { ownerId, status });
    await seedVacancy(db, { ownerId, status: "new" });

    const list = await handler.execute({ ownerId, status });

    expect(list).toEqual(
      VacancyList.decode({
        items: [toVacancyResponse(vacancy)],
        nextCursor: null,
      }),
    );
  });

  it("returns every vacancy once when the pages are read by the cursor", async () => {
    const { ownerId, handler } = await setup();
    const limit = PaginationLimit.decode(2);
    const oldest = await seedVacancy(db, { ownerId, id: OLDEST_ID });
    const middle = await seedVacancy(db, { ownerId, id: MIDDLE_ID });
    const newest = await seedVacancy(db, { ownerId, id: NEWEST_ID });

    const firstPage = await handler.execute({ ownerId, limit });
    const secondPage = await handler.execute({ ownerId, limit, cursor: MIDDLE_ID });

    expect(firstPage).toEqual(
      VacancyList.decode({
        items: [toVacancyResponse(newest), toVacancyResponse(middle)],
        nextCursor: MIDDLE_ID,
      }),
    );
    expect(secondPage).toEqual(
      VacancyList.decode({
        items: [toVacancyResponse(oldest)],
        nextCursor: null,
      }),
    );
  });
});
