import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import { Email, IsoDateTime, Password } from "@job-manager/contract";
import { type Database, users } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { CreateUserHandler } from "../commands/create-user.js";
import { UserNotFoundError } from "../errors/user-not-found-error.js";
import { UserRepository } from "../repositories/user-repository.js";
import { GetUserHandler } from "./get-user.js";

const PASSWORD = "correct-horse-battery-staple";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

describe("GetUserHandler", () => {
  it("returns only the public fields of the user", async () => {
    const createUser = new CreateUserHandler(
      new UserRepository(db),
      new PasswordHasher({ logN: 10 }),
    );
    const command = { email: Email.parse("me@test.io"), password: Password.parse(PASSWORD) };
    const other = { email: Email.parse("other@test.io"), password: Password.parse(PASSWORD) };
    const userId = unwrap(await createUser.execute(command));
    await createUser.execute(other);

    const createdAt = new Date("2026-01-02T03:04:05.678Z");
    const updatedAt = new Date("2026-02-03T04:05:06.789Z");
    await db.update(users).set({ createdAt, updatedAt }).where(eq(users.id, userId));

    const result = await new GetUserHandler(db).execute({ userId });

    assert(result.isOk);
    expect(result.value).toStrictEqual({
      id: userId,
      email: "me@test.io",
      createdAt: IsoDateTime.parse("2026-01-02T03:04:05.678Z"),
      updatedAt: IsoDateTime.parse("2026-02-03T04:05:06.789Z"),
    });
  });

  it("returns UserNotFoundError for a missing user", async () => {
    const result = await new GetUserHandler(db).execute({ userId: generateId() });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UserNotFoundError);
  });
});
