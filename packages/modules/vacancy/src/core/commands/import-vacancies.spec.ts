import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { unwrap } from "@job-manager/lib/result";
import { VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import { type Database, vacancies as vacanciesTable } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";
import { ImportVacanciesHandler, type ImportVacancyPost } from "./import-vacancies.js";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function post(url: string, description = "<p>Remote team</p>"): ImportVacancyPost {
  return {
    url: VacancyUrl.parse(url),
    position: VacancyPosition.parse("Rust Developer"),
    description: VacancyDescription.parse(description),
  };
}

async function setup() {
  const ownerId = await createTestUser(db);
  const vacancies = new VacancyRepository(db);
  const handler = new ImportVacanciesHandler(vacancies);
  const findStored = () =>
    db
      .select({ url: vacanciesTable.url, status: vacanciesTable.status })
      .from(vacanciesTable)
      .where(eq(vacanciesTable.ownerId, ownerId))
      .orderBy(vacanciesTable.url);
  return { ownerId, vacancies, handler, findStored };
}

describe("ImportVacanciesHandler", () => {
  it("creates vacancies for valid posts of the owner", async () => {
    const { ownerId, handler, findStored } = await setup();

    const result = await handler.execute({
      ownerId,
      posts: [post("https://example.com/jobs/1"), post("https://example.com/jobs/2")],
    });

    expect(result).toEqual({ created: 2, duplicates: 0, rejected: 0 });
    expect(await findStored()).toEqual([
      { url: "https://example.com/jobs/1", status: "new" },
      { url: "https://example.com/jobs/2", status: "new" },
    ]);
  });

  it("counts posts that already exist as duplicates", async () => {
    const { ownerId, vacancies, handler, findStored } = await setup();
    const existing = post("https://example.com/jobs/1");
    await vacancies.save(Vacancy.create({ ownerId, post: unwrap(VacancyPost.create(existing)) }));

    const result = await handler.execute({
      ownerId,
      posts: [existing, post("https://example.com/jobs/2")],
    });

    expect(result).toEqual({ created: 1, duplicates: 1, rejected: 0 });
    expect(await findStored()).toHaveLength(2);
  });

  it("counts a post repeated in one import as a duplicate", async () => {
    const { ownerId, handler, findStored } = await setup();
    const repeated = post("https://example.com/jobs/1");

    const result = await handler.execute({ ownerId, posts: [repeated, repeated] });

    expect(result).toEqual({ created: 1, duplicates: 1, rejected: 0 });
    expect(await findStored()).toHaveLength(1);
  });

  it("creates a vacancy for a post that another owner already has", async () => {
    const { ownerId, handler, findStored } = await setup();
    const shared = post("https://example.com/jobs/1");
    await handler.execute({ ownerId: await createTestUser(db), posts: [shared] });

    const result = await handler.execute({ ownerId, posts: [shared] });

    expect(result).toEqual({ created: 1, duplicates: 0, rejected: 0 });
    expect(await findStored()).toHaveLength(1);
  });

  it("rejects invalid posts and imports the rest", async () => {
    const { ownerId, handler, findStored } = await setup();

    const result = await handler.execute({
      ownerId,
      posts: [
        post("https://example.com/jobs/1", "<script>alert(1)</script>"),
        post("https://example.com/jobs/2"),
      ],
    });

    expect(result).toEqual({ created: 1, duplicates: 0, rejected: 1 });
    expect(await findStored()).toEqual([{ url: "https://example.com/jobs/2", status: "new" }]);
  });

  it("inserts all valid posts with one insertMany call", async () => {
    const { ownerId, vacancies, handler } = await setup();
    const insertMany = vi.spyOn(vacancies, "insertMany");

    await handler.execute({
      ownerId,
      posts: [post("https://example.com/jobs/1"), post("https://example.com/jobs/2")],
    });

    expect(insertMany).toHaveBeenCalledTimes(1);
    expect(insertMany.mock.calls[0]?.[0]).toHaveLength(2);
  });
});
