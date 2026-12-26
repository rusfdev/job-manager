import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import {
  type Vacancy,
  VacancyDescription,
  type VacancyId,
  VacancyPosition,
} from "@job-manager/contract";
import { type Database, type SelectVacancy, vacancies } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { seedVacancy } from "../__tests__/seed-vacancy.js";
import {
  InvalidVacancyDescriptionError,
  sanitizeDescription,
  VacancyNotFoundError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";
import { UpdateVacancyHandler, type UpdateVacancyCommand } from "./update-vacancy.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new UpdateVacancyHandler(db);
  const findVacancy = async (id: VacancyId) => {
    const [row] = await db.select().from(vacancies).where(eq(vacancies.id, id));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

describe("UpdateVacancyHandler", () => {
  it("updates only the given vacancy and returns it", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });
    const secondVacancy = await seedVacancy(db, { ownerId: actor.id });
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const cmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode('<p class="lead">text<script>alert(1)</script></p>'),
    } satisfies UpdateVacancyCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const updatedVacancy = await findVacancy(vacancy.id);
    assert(updatedVacancy);

    const expectedVacancy: SelectVacancy = {
      ...vacancy,
      updatedAt: updatedVacancy.updatedAt,
      position: cmd.position,
      description: unwrap(sanitizeDescription(cmd.description)),
    };

    expect(updatedVacancy).toEqual(expectedVacancy);
    expect(await findVacancy(secondVacancy.id)).toEqual(secondVacancy);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(3);
    expect(result.value).toEqual(toVacancy(expectedVacancy));
  });

  it("keeps the other fields when only the position changes", async () => {
    const { actor, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });

    const cmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      position: VacancyPosition.decode("New position"),
    } satisfies UpdateVacancyCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const updatedVacancy = await findVacancy(vacancy.id);
    assert(updatedVacancy);

    const expectedVacancy: SelectVacancy = {
      ...vacancy,
      updatedAt: updatedVacancy.updatedAt,
      position: cmd.position,
    };

    expect(updatedVacancy).toEqual(expectedVacancy);
    expect(await db.$count(vacancies)).toBe(1);
    expect(result.value).toEqual(toVacancy(expectedVacancy));
  });

  it("keeps the changes of both simultaneous requests and lets the last one win", async () => {
    const { actor, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });

    const firstCmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      position: VacancyPosition.decode("First position"),
      description: VacancyDescription.decode("<p>First description</p>"),
    } satisfies UpdateVacancyCommand;
    const secondCmd = {
      ownerId: actor.id,
      vacancyId: vacancy.id,
      description: VacancyDescription.decode("<p>Second description</p>"),
    } satisfies UpdateVacancyCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(firstCmd),
      () => handler.execute(secondCmd),
    ]);
    assert(first.isOk);
    assert(second.isOk);

    const updatedVacancy = await findVacancy(vacancy.id);
    assert(updatedVacancy);

    const expectedVacancy: SelectVacancy = {
      ...vacancy,
      updatedAt: updatedVacancy.updatedAt,
      position: firstCmd.position,
      description: unwrap(sanitizeDescription(secondCmd.description)),
    };

    expect(updatedVacancy).toEqual(expectedVacancy);
    expect(await db.$count(vacancies)).toBe(1);
    expect(second.value).toEqual(toVacancy(expectedVacancy));
    expect(first.value).toEqual({
      ...toVacancy(expectedVacancy),
      updatedAt: first.value.updatedAt,
      description: unwrap(sanitizeDescription(firstCmd.description)),
    } satisfies Vacancy);
  });

  it("returns VacancyNotFoundError for a missing vacancy", async () => {
    const { actor, handler } = await setup();

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: generateId<VacancyId>(),
      position: VacancyPosition.decode("New position"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await db.$count(vacancies)).toBe(0);
  });

  it("returns VacancyNotFoundError for a vacancy of another user and changes nothing", async () => {
    const { actor, stranger, handler, findVacancy } = await setup();
    const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: strangerVacancy.id,
      position: VacancyPosition.decode("New position"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(VacancyNotFoundError);
    expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });

  it("returns InvalidVacancyDescriptionError for a description without content and changes nothing", async () => {
    const { actor, handler, findVacancy } = await setup();
    const vacancy = await seedVacancy(db, { ownerId: actor.id });

    const result = await handler.execute({
      ownerId: actor.id,
      vacancyId: vacancy.id,
      position: VacancyPosition.decode("New position"),
      description: VacancyDescription.decode("<!-- empty -->"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyDescriptionError);
    expect(await findVacancy(vacancy.id)).toEqual(vacancy);
    expect(await db.$count(vacancies)).toBe(1);
  });
});
