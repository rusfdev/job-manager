import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { UserId } from "@job-manager/contract";
import { type Database, users } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { UserNotFoundError } from "../errors/user-not-found-error.js";
import { toUser } from "../mappers/user-mapper.js";
import { GetUserHandler } from "./get-user.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

function setup() {
  return { handler: new GetUserHandler(db) };
}

describe("GetUserHandler", () => {
  it("returns the given user", async () => {
    const { handler } = setup();
    await seedUser(db);
    const user = await seedUser(db);
    await seedUser(db);

    const result = await handler.execute({ userId: user.id });

    assert(result.isOk);
    expect(result.value).toEqual(toUser(user));
    expect(await db.$count(users)).toBe(3);
  });

  it("returns UserNotFoundError for a missing user", async () => {
    const { handler } = setup();

    const result = await handler.execute({ userId: generateId<UserId>() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UserNotFoundError);
    expect(await db.$count(users)).toBe(0);
  });
});
