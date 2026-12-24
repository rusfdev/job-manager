import { PasswordHasher } from "@nestjs/authentication";
import { assert, beforeAll, describe, expect, it, vi } from "vitest";
import { generateId } from "@job-manager/common";
import { Email } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { User } from "../domain/user.js";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";
import { UserRepository } from "../repositories/user-repository.js";
import { VerifyCredentialsHandler } from "./verify-credentials.js";

const PASSWORD = "correct-horse-battery-staple";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

async function setup({ storedLogN = 10 } = {}) {
  const email = Email.parse(`${generateId()}@test.io`);
  const passwordHash = await new PasswordHasher({ logN: storedLogN }).hash(PASSWORD);
  const user = User.create({ email, passwordHash });
  const users = new UserRepository(db);
  await users.save(user);
  const hasher = new PasswordHasher({ logN: 10 });
  const handler = new VerifyCredentialsHandler(users, hasher);
  return { email, passwordHash, user, users, hasher, handler };
}

describe("VerifyCredentialsHandler", () => {
  it("returns the id of the user and keeps a current password hash", async () => {
    const { email, passwordHash, user, users, handler } = await setup();

    const result = await handler.execute({ email, password: PASSWORD });

    assert(result.isOk);
    expect(result.value).toBe(user.id);
    const stored = await users.findByEmail(email);
    assert(stored);
    expect(stored.passwordHash).toBe(passwordHash);
    expect(stored.version).toBe(1);
  });

  it("saves a new password hash when the stored one is outdated", async () => {
    const { email, passwordHash, user, users, hasher, handler } = await setup({ storedLogN: 11 });

    const result = await handler.execute({ email, password: PASSWORD });

    assert(result.isOk);
    expect(result.value).toBe(user.id);
    const stored = await users.findByEmail(email);
    assert(stored);
    expect(stored.passwordHash).not.toBe(passwordHash);
    expect(hasher.needsRehash(stored.passwordHash)).toBe(false);
    expect(await hasher.verify(PASSWORD, stored.passwordHash)).toBe(true);
    expect(stored.version).toBe(2);
  });
});

describe("VerifyCredentialsHandler errors", () => {
  it("returns InvalidCredentialsError for a wrong password and keeps an outdated hash", async () => {
    const { email, passwordHash, users, handler } = await setup({ storedLogN: 11 });

    const result = await handler.execute({ email, password: "wrong" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    const stored = await users.findByEmail(email);
    assert(stored);
    expect(stored.passwordHash).toBe(passwordHash);
  });

  it("returns InvalidCredentialsError for an unknown email after a password check", async () => {
    const { hasher, handler } = await setup();
    const verify = vi.spyOn(hasher, "verify");

    const result = await handler.execute({
      email: Email.parse("unknown@test.io"),
      password: PASSWORD,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    expect(verify.mock.calls).toStrictEqual([[PASSWORD, undefined]]);
  });
});
