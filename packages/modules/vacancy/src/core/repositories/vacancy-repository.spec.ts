import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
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
import { VacancyRepository } from "./vacancy-repository.js";

const FIRST_URL = VacancyUrl.parse("https://example.com/jobs/1");
const SECOND_URL = VacancyUrl.parse("https://example.com/jobs/2");

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function createVacancy(ownerId: UserId, url: VacancyUrl = FIRST_URL): Vacancy {
  const post = {
    url,
    position: VacancyPosition.parse("Rust Developer"),
    description: VacancyDescription.parse("<p>Remote team</p>"),
  };
  return Vacancy.create({ ownerId, post: unwrap(VacancyPost.create(post)) });
}

describe("VacancyRepository", () => {
  it("restores a created vacancy as it was saved", async () => {
    const vacancies = new VacancyRepository(db);
    const vacancy = createVacancy(await createTestUser(db));

    await vacancies.save(vacancy);

    const stored = await vacancies.findById(vacancy.id);
    assert(stored);
    expect(stored.id).toBe(vacancy.id);
    expect(stored.ownerId).toBe(vacancy.ownerId);
    expect(stored.post.equals(vacancy.post)).toBe(true);
    expect(stored.status).toBe("new");
    expect(stored.version).toBe(1);
  });

  it("returns null for a missing vacancy", async () => {
    const vacancies = new VacancyRepository(db);

    expect(await vacancies.findById(generateId())).toBeNull();
  });

  it("restores a changed vacancy with its new status and the next version", async () => {
    const vacancies = new VacancyRepository(db);
    const vacancy = createVacancy(await createTestUser(db));
    await vacancies.save(vacancy);
    const reloaded = await vacancies.findById(vacancy.id);
    assert(reloaded);

    unwrap(reloaded.transition("apply"));
    await vacancies.save(reloaded);

    const stored = await vacancies.findById(vacancy.id);
    assert(stored);
    expect(stored.status).toBe("applied");
    expect(stored.post.equals(vacancy.post)).toBe(true);
    expect(stored.version).toBe(2);
  });

  it("rejects a stale version with OptimisticConcurrencyError and keeps the first save", async () => {
    const vacancies = new VacancyRepository(db);
    const vacancy = createVacancy(await createTestUser(db));
    await vacancies.save(vacancy);
    const first = await vacancies.findById(vacancy.id);
    const second = await vacancies.findById(vacancy.id);
    assert(first && second);

    unwrap(first.transition("apply"));
    unwrap(second.transition("hide"));
    await vacancies.save(first);

    await expect(vacancies.save(second)).rejects.toBeInstanceOf(OptimisticConcurrencyError);
    const stored = await vacancies.findById(vacancy.id);
    assert(stored);
    expect(stored.status).toBe("applied");
    expect(stored.version).toBe(2);
  });
});

describe("VacancyRepository url uniqueness", () => {
  it("rejects a second vacancy of the owner with the same url with UniqueConstraintError", async () => {
    const vacancies = new VacancyRepository(db);
    const ownerId = await createTestUser(db);
    await vacancies.save(createVacancy(ownerId));

    await expect(vacancies.save(createVacancy(ownerId))).rejects.toBeInstanceOf(
      UniqueConstraintError,
    );
  });

  it("finds an existing url only for its owner", async () => {
    const vacancies = new VacancyRepository(db);
    const ownerId = await createTestUser(db);
    await vacancies.save(createVacancy(ownerId));

    expect(await vacancies.existsByOwnerAndUrl(ownerId, FIRST_URL)).toBe(true);
    expect(await vacancies.existsByOwnerAndUrl(ownerId, SECOND_URL)).toBe(false);
    expect(await vacancies.existsByOwnerAndUrl(await createTestUser(db), FIRST_URL)).toBe(false);
  });

  it("inserts many vacancies, skips existing urls of the owner and returns the inserted count", async () => {
    const vacancies = new VacancyRepository(db);
    const ownerId = await createTestUser(db);
    const existing = createVacancy(ownerId, FIRST_URL);
    await vacancies.save(existing);
    const duplicate = createVacancy(ownerId, FIRST_URL);
    const added = createVacancy(ownerId, SECOND_URL);
    const ofAnotherOwner = createVacancy(await createTestUser(db), FIRST_URL);

    const inserted = await vacancies.insertMany([duplicate, added, ofAnotherOwner]);

    expect(inserted).toBe(2);
    expect(await vacancies.findById(existing.id)).not.toBeNull();
    expect(await vacancies.findById(duplicate.id)).toBeNull();
    expect(await vacancies.findById(added.id)).not.toBeNull();
    expect(await vacancies.findById(ofAnotherOwner.id)).not.toBeNull();
  });

  it("inserts nothing for an empty list", async () => {
    const vacancies = new VacancyRepository(db);

    expect(await vacancies.insertMany([])).toBe(0);
  });
});
