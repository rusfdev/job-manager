import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import {
  type UserId,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { DeleteVacancyHandler } from "./delete-vacancy.js";

const POST = {
  url: VacancyUrl.parse("https://example.com/jobs/1"),
  position: VacancyPosition.parse("Rust Developer"),
  description: VacancyDescription.parse("<p>Remote team</p>"),
};

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup() {
  const ownerId = await createTestUser(db);
  const vacancies = new VacancyRepository(db);
  const handler = new DeleteVacancyHandler(vacancies);
  return { ownerId, vacancies, handler };
}

async function saveVacancy(vacancies: VacancyRepository, ownerId: UserId): Promise<Vacancy> {
  const vacancy = Vacancy.create({ ownerId, post: unwrap(VacancyPost.create(POST)) });
  await vacancies.save(vacancy);
  return vacancy;
}

describe("DeleteVacancyHandler", () => {
  it("deletes only the given vacancy", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const vacancy = await saveVacancy(vacancies, ownerId);
    const other = await saveVacancy(vacancies, await createTestUser(db));

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(result.isOk);
    expect(await vacancies.findById(vacancy.id)).toBeNull();
    expect(await vacancies.findById(other.id)).not.toBeNull();
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { ownerId, handler } = await setup();

    const result = await handler.execute({ ownerId, vacancyId: generateId() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
  });

  it("returns VacancyNotFoundError for a vacancy of another actor and keeps it", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const vacancy = await saveVacancy(vacancies, await createTestUser(db));

    const result = await handler.execute({ ownerId, vacancyId: vacancy.id });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await vacancies.findById(vacancy.id)).not.toBeNull();
  });
});
