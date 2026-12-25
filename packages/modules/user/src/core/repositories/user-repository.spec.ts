import { assert, beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
import { Email } from "@job-manager/contract";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { User } from "../domain/user.js";
import { UserRepository } from "./user-repository.js";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function createUser(): User {
  const email = Email.parse(`${generateId()}@test.io`);
  return User.create({ email, passwordHash: "first-hash" });
}

describe("UserRepository", () => {
  it("restores a created user as it was saved", async () => {
    const users = new UserRepository(db);
    const user = createUser();

    await users.save(user);

    const stored = await users.findByEmail(user.email);
    assert(stored);
    expect(stored.id).toBe(user.id);
    expect(stored.email).toBe(user.email);
    expect(stored.passwordHash).toBe("first-hash");
    expect(stored.version).toBe(1);
  });

  it("finds only an existing email", async () => {
    const users = new UserRepository(db);
    const user = createUser();
    await users.save(user);
    const { email: missing } = createUser();

    expect(await users.existsByEmail(user.email)).toBe(true);
    expect(await users.existsByEmail(missing)).toBe(false);
    expect(await users.findByEmail(missing)).toBeNull();
  });

  it("restores a changed user with its new password hash and the next version", async () => {
    const users = new UserRepository(db);
    const user = createUser();
    await users.save(user);
    const reloaded = await users.findByEmail(user.email);
    assert(reloaded);

    reloaded.changePasswordHash("second-hash");
    await users.save(reloaded);

    const stored = await users.findByEmail(user.email);
    assert(stored);
    expect(stored.id).toBe(user.id);
    expect(stored.passwordHash).toBe("second-hash");
    expect(stored.version).toBe(2);
  });

  it("rejects a second user with the same email with UniqueConstraintError", async () => {
    const users = new UserRepository(db);
    const { email } = createUser();
    await users.save(User.create({ email, passwordHash: "first-hash" }));

    await expect(
      users.save(User.create({ email, passwordHash: "second-hash" })),
    ).rejects.toBeInstanceOf(UniqueConstraintError);
  });

  it("rejects a stale version with OptimisticConcurrencyError and keeps the first save", async () => {
    const users = new UserRepository(db);
    const user = createUser();
    await users.save(user);
    const first = await users.findByEmail(user.email);
    const second = await users.findByEmail(user.email);
    assert(first && second);

    first.changePasswordHash("second-hash");
    second.changePasswordHash("third-hash");
    await users.save(first);

    await expect(users.save(second)).rejects.toBeInstanceOf(OptimisticConcurrencyError);
    const stored = await users.findByEmail(user.email);
    assert(stored);
    expect(stored.passwordHash).toBe("second-hash");
    expect(stored.version).toBe(2);
  });
});
