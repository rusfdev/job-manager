import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import { Email, User, type UserId } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { UserNotFoundError } from "../errors/user-not-found-error.js";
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
  it("returns only the public fields of the given user", async () => {
    const { handler } = setup();
    const email = Email.decode("me@test.io");
    const createdAt = IsoDateTime.decode("2026-01-02T03:04:05.678Z");
    const updatedAt = IsoDateTime.decode("2026-02-03T04:05:06.789Z");
    await seedUser(db, { email: Email.decode("another@test.io") });
    const user = await seedUser(db, {
      email,
      passwordHash: "secret-password-hash",
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    });

    const result = await handler.execute({ userId: user.id });

    assert(result.isOk);
    expect(result.value).toEqual(
      User.decode({
        id: user.id,
        email,
        createdAt,
        updatedAt,
      }),
    );
  });

  it("returns UserNotFoundError for a missing user", async () => {
    const { handler } = setup();
    const userId = generateId<UserId>();

    const result = await handler.execute({ userId });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UserNotFoundError);
  });
});
