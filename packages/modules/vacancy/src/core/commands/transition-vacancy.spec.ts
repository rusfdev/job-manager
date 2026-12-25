import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import {
  type UserId,
  VacancyDescription,
  type VacancyId,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { InvalidVacancyTransitionError } from "../domain/errors/invalid-vacancy-transition-error.js";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { TransitionVacancyHandler } from "./transition-vacancy.js";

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
  const handler = new TransitionVacancyHandler(vacancies);
  return { ownerId, vacancies, handler };
}

async function createSavedVacancy(
  vacancies: VacancyRepository,
  ownerId: UserId,
): Promise<VacancyId> {
  const vacancy = Vacancy.create({ ownerId, post: unwrap(VacancyPost.create(POST)) });
  await vacancies.save(vacancy);
  return vacancy.id;
}

describe("TransitionVacancyHandler", () => {
  it("saves the new status of the vacancy of the actor", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const vacancyId = await createSavedVacancy(vacancies, ownerId);

    const result = await handler.execute({ ownerId, vacancyId, transition: "apply" });

    assert(result.isOk);
    const stored = await vacancies.findById(vacancyId);
    expect(stored?.status).toBe("applied");
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { ownerId, handler } = await setup();

    const result = await handler.execute({
      ownerId,
      vacancyId: generateId<VacancyId>(),
      transition: "apply",
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
  });

  it("returns VacancyNotFoundError for a vacancy of another actor and changes nothing", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const vacancyId = await createSavedVacancy(vacancies, await createTestUser(db));

    const result = await handler.execute({ ownerId, vacancyId, transition: "apply" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    const stored = await vacancies.findById(vacancyId);
    expect(stored?.status).toBe("new");
  });

  it("returns InvalidVacancyTransitionError for a disallowed transition and changes nothing", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const vacancyId = await createSavedVacancy(vacancies, ownerId);

    const result = await handler.execute({ ownerId, vacancyId, transition: "accept_offer" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
    const stored = await vacancies.findById(vacancyId);
    expect(stored?.status).toBe("new");
  });
});
