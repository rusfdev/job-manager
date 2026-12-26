import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Email, Password, Version } from "@job-manager/contract";
import { type Database, type SelectUser, users } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { EmailAlreadyExistsError } from "../errors/email-already-exists-error.js";
import { UserRepository } from "../repositories/user-repository.js";
import { CreateUserHandler } from "./create-user.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

function setup() {
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const handler = new CreateUserHandler(new UserRepository(db), passwordHasher);
  return { passwordHasher, handler };
}

describe("CreateUserHandler", () => {
  it("saves a new user with a hashed password and returns its id", async () => {
    const { passwordHasher, handler } = setup();
    const email = Email.decode("new@test.io");
    const password = Password.decode("correct-horse-battery-staple");
    const anotherUser = await seedUser(db, { email: Email.decode("another@test.io") });

    const result = await handler.execute({ email, password });

    assert(result.isOk);
    expect(new Set(await db.select().from(users))).toEqual(
      new Set<SelectUser>([
        anotherUser,
        {
          id: result.value,
          email,
          passwordHash: expect.any(String),
          version: Version.decode(1),
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      ]),
    );
    const [savedUser] = await db.select().from(users).where(eq(users.id, result.value));
    assert(savedUser);
    expect(await passwordHasher.verify(password, savedUser.passwordHash)).toBe(true);
  });

  it("returns EmailAlreadyExistsError for a taken email and saves nothing", async () => {
    const { handler } = setup();
    const email = Email.decode("taken@test.io");
    const user = await seedUser(db, { email, passwordHash: "old-password-hash" });

    const result = await handler.execute({
      email,
      password: Password.decode("correct-horse-battery-staple"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(EmailAlreadyExistsError);
    expect(await db.select().from(users)).toEqual([user]);
  });
});
