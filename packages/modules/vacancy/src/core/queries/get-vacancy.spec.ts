import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { IsoDateTime } from "@job-manager/lib/time";
import { Vacancy, VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import { VacancyNotFoundError } from "../domain/vacancy.js";
import { GetVacancyHandler } from "./get-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const owner = await seedUser(db);
  return { ownerId: owner.id, handler: new GetVacancyHandler(db) };
}

describe("GetVacancyHandler", () => {
  it("returns the given vacancy of the owner", async () => {
    const { ownerId, handler } = await setup();
    const url = VacancyUrl.decode("https://example.com/jobs/rust");
    const position = VacancyPosition.decode("Rust Developer");
    const description = VacancyDescription.decode("<p>Remote team</p>");
    const status = "applied";
    const createdAt = IsoDateTime.decode("2026-01-02T03:04:05.678Z");
    const updatedAt = IsoDateTime.decode("2026-02-03T04:05:06.789Z");
    await seedVacancy(db, { ownerId });
    const vacancy = await seedVacancy(db, {
      ownerId,
      url,
      position,
      description,
      status,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(result.isOk);
    expect(result.value).toEqual(
      Vacancy.decode({
        id: vacancy.id,
        url,
        position,
        description,
        status,
        createdAt,
        updatedAt,
      }),
    );
  });

  it("returns VacancyNotFoundError for a vacancy of another user", async () => {
    const { ownerId, handler } = await setup();
    const anotherOwner = await seedUser(db);
    const vacancy = await seedVacancy(db, { ownerId: anotherOwner.id });

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
  });
});
