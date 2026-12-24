import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { assert, beforeAll, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/common";
import { Email, Password } from "@job-manager/contract";
import { type Database, users as usersTable } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { EmailAlreadyExistsError } from "../errors/email-already-exists-error.js";
import { UserRepository } from "../repositories/user-repository.js";
import { CreateUserHandler } from "./create-user.js";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function setup() {
  const command = {
    email: Email.parse(`${generateId()}@test.io`),
    password: Password.parse("correct-horse-battery-staple"),
  };
  const users = new UserRepository(db);
  const hasher = new PasswordHasher({ logN: 10 });
  const handler = new CreateUserHandler(users, hasher);
  const countStored = () => db.$count(usersTable, eq(usersTable.email, command.email));
  return { command, users, hasher, handler, countStored };
}

describe("CreateUserHandler", () => {
  it("saves a new user with a hashed password and returns its id", async () => {
    const { command, users, hasher, handler } = setup();

    const result = await handler.execute(command);

    assert(result.isOk);
    const stored = await users.findByEmail(command.email);
    assert(stored);
    expect(stored.id).toBe(result.value);
    expect(stored.version).toBe(1);
    expect(stored.passwordHash).not.toContain(command.password);
    expect(await hasher.verify(command.password, stored.passwordHash)).toBe(true);
  });

  it("returns EmailAlreadyExistsError for a taken email and saves nothing", async () => {
    const { command, handler, countStored } = setup();
    await handler.execute(command);

    const result = await handler.execute(command);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(EmailAlreadyExistsError);
    expect(await countStored()).toBe(1);
  });

  it("returns EmailAlreadyExistsError when the same email is saved after the check", async () => {
    const { command, users, handler, countStored } = setup();
    await handler.execute(command);
    vi.spyOn(users, "existsByEmail").mockResolvedValueOnce(false);

    const result = await handler.execute(command);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(EmailAlreadyExistsError);
    expect(await countStored()).toBe(1);
  });
});
