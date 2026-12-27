import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Email, type UserId } from "@job-manager/contract";
import { type Database, type SelectUser, users } from "@job-manager/database";
import { createDatabase, resetDatabase, runConcurrently, seedUser } from "@job-manager/testing";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";
import { type VerifyCredentialsCommand, VerifyCredentialsHandler } from "./verify-credentials.js";

const PASSWORD = "correct-horse-battery-staple";
const NOW = new Date("2026-01-01T12:00:00Z");

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

afterEach(() => {
  vi.useRealTimers();
});

function setup() {
  const passwordHasher = new PasswordHasher({ logN: 11 });
  const outdatedPasswordHasher = new PasswordHasher({ logN: 10 });
  const handler = new VerifyCredentialsHandler(db, passwordHasher);
  const findUser = async (id: UserId) => {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  };
  return { passwordHasher, outdatedPasswordHasher, handler, findUser };
}

describe("VerifyCredentialsHandler", () => {
  it("returns the id of the user and keeps a current password hash", async () => {
    const { passwordHasher, handler, findUser } = setup();
    const secondUser = await seedUser(db, { passwordHash: await passwordHasher.hash("another") });
    const user = await seedUser(db, { passwordHash: await passwordHasher.hash(PASSWORD) });

    const result = await handler.execute({ email: user.email, password: PASSWORD });

    assert(result.isOk);
    expect(result.value).toBe(user.id);
    expect(await findUser(user.id)).toEqual(user);
    expect(await findUser(secondUser.id)).toEqual(secondUser);
    expect(await db.$count(users)).toBe(2);
  });

  it("replaces an outdated password hash of only the given user", async () => {
    const { passwordHasher, outdatedPasswordHasher, handler, findUser } = setup();
    vi.setSystemTime(NOW);
    const passwordHash = await outdatedPasswordHasher.hash(PASSWORD);
    const secondUser = await seedUser(db, { passwordHash });
    const user = await seedUser(db, { passwordHash });

    const result = await handler.execute({ email: user.email, password: PASSWORD });
    assert(result.isOk);

    const updatedUser = await findUser(user.id);
    assert(updatedUser);

    expect(result.value).toBe(user.id);
    expect(updatedUser).toEqual({
      ...user,
      passwordHash: updatedUser.passwordHash,
      updatedAt: NOW,
    } satisfies SelectUser);
    expect(passwordHasher.needsRehash(updatedUser.passwordHash)).toBe(false);
    expect(await passwordHasher.verify(PASSWORD, updatedUser.passwordHash)).toBe(true);
    expect(await findUser(secondUser.id)).toEqual(secondUser);
    expect(await db.$count(users)).toBe(2);
  });

  it("accepts both simultaneous sign-ins and replaces an outdated password hash once", async () => {
    const { passwordHasher, outdatedPasswordHasher, handler, findUser } = setup();
    vi.setSystemTime(NOW);
    const user = await seedUser(db, { passwordHash: await outdatedPasswordHasher.hash(PASSWORD) });
    const hash = vi.spyOn(passwordHasher, "hash");

    const cmd = { email: user.email, password: PASSWORD } satisfies VerifyCredentialsCommand;

    const [first, second] = await runConcurrently(db, [
      () => handler.execute(cmd),
      () => handler.execute(cmd),
    ]);

    assert(first.isOk);
    assert(second.isOk);
    expect(first.value).toBe(user.id);
    expect(second.value).toBe(user.id);
    expect(hash).toHaveBeenCalledTimes(1);

    const updatedUser = await findUser(user.id);
    assert(updatedUser);
    expect(updatedUser).toEqual({
      ...user,
      passwordHash: updatedUser.passwordHash,
      updatedAt: NOW,
    } satisfies SelectUser);
    expect(passwordHasher.needsRehash(updatedUser.passwordHash)).toBe(false);
    expect(await passwordHasher.verify(PASSWORD, updatedUser.passwordHash)).toBe(true);
    expect(await db.$count(users)).toBe(1);
  });

  it("returns InvalidCredentialsError for a wrong password and keeps an outdated hash", async () => {
    const { outdatedPasswordHasher, handler, findUser } = setup();
    const user = await seedUser(db, { passwordHash: await outdatedPasswordHasher.hash(PASSWORD) });

    const result = await handler.execute({ email: user.email, password: "wrong-password" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    expect(await findUser(user.id)).toEqual(user);
    expect(await db.$count(users)).toBe(1);
  });

  it("returns InvalidCredentialsError for an unknown email after checking the password", async () => {
    const { passwordHasher, handler, findUser } = setup();
    const user = await seedUser(db, { passwordHash: await passwordHasher.hash(PASSWORD) });
    const verify = vi.spyOn(passwordHasher, "verify");

    const result = await handler.execute({
      email: Email.decode("unknown@test.io"),
      password: PASSWORD,
    });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    expect(verify.mock.calls).toEqual([[PASSWORD, undefined]]);
    expect(await findUser(user.id)).toEqual(user);
    expect(await db.$count(users)).toBe(1);
  });
});
