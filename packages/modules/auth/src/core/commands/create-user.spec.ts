import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Email, Password, type UserId } from "@job-manager/contract";
import { type Database, type SelectUser, users } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { EmailAlreadyExistsError } from "../errors/email-already-exists-error.js";
import { toUser } from "../mappers/user-mapper.js";
import { type CreateUserCommand, CreateUserHandler } from "./create-user.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

function setup() {
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const handler = new CreateUserHandler(db, passwordHasher);
  const findUser = async (id: UserId) => {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  };
  return { passwordHasher, handler, findUser };
}

describe("CreateUserHandler", () => {
  it("saves a new user with a hashed password, returns it and keeps the others", async () => {
    const { passwordHasher, handler, findUser } = setup();
    const existingUser = await seedUser(db);

    const cmd = {
      email: Email.decode("new@test.io"),
      password: Password.decode("correct-horse-battery-staple"),
    } satisfies CreateUserCommand;

    const result = await handler.execute(cmd);
    assert(result.isOk);

    const savedUser = await findUser(result.value.id);
    assert(savedUser);

    const expectedUser: SelectUser = {
      id: savedUser.id,
      email: cmd.email,
      passwordHash: savedUser.passwordHash,
      createdAt: savedUser.createdAt,
      updatedAt: savedUser.updatedAt,
    };

    expect(savedUser).toEqual(expectedUser);
    expect(result.value).toEqual(toUser(expectedUser));
    expect(await passwordHasher.verify(cmd.password, savedUser.passwordHash)).toBe(true);
    expect(await findUser(existingUser.id)).toEqual(existingUser);
    expect(await db.$count(users)).toBe(2);
  });

  it("saves the user of the first of two simultaneous requests and returns EmailAlreadyExistsError for the second", async () => {
    const { passwordHasher, handler, findUser } = setup();
    const email = Email.decode("new@test.io");
    const firstCmd = {
      email,
      password: Password.decode("first-password"),
    } satisfies CreateUserCommand;
    const secondCmd = {
      email,
      password: Password.decode("second-password"),
    } satisfies CreateUserCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(firstCmd),
      () => handler.execute(secondCmd),
    ]);

    assert(first.isOk);
    assert(!second.isOk);
    expect(second.error).toBeInstanceOf(EmailAlreadyExistsError);

    const savedUser = await findUser(first.value.id);
    assert(savedUser);

    const expectedUser: SelectUser = {
      id: savedUser.id,
      email,
      passwordHash: savedUser.passwordHash,
      createdAt: savedUser.createdAt,
      updatedAt: savedUser.updatedAt,
    };

    expect(savedUser).toEqual(expectedUser);
    expect(first.value).toEqual(toUser(expectedUser));
    expect(await passwordHasher.verify(firstCmd.password, savedUser.passwordHash)).toBe(true);
    expect(await db.$count(users)).toBe(1);
  });

  it("returns EmailAlreadyExistsError for a taken email and changes nothing", async () => {
    const { handler, findUser } = setup();
    const user = await seedUser(db, { passwordHash: "old-password-hash" });

    const result = await handler.execute({
      email: user.email,
      password: Password.decode("correct-horse-battery-staple"),
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(EmailAlreadyExistsError);
    expect(await findUser(user.id)).toEqual(user);
    expect(await db.$count(users)).toBe(1);
  });
});
