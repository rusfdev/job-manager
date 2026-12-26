import { PasswordHasher } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { assert, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Email, Version } from "@job-manager/contract";
import { type Database, type SelectUser, users } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";
import { UserRepository } from "../repositories/user-repository.js";
import { VerifyCredentialsHandler } from "./verify-credentials.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

function setup() {
  const passwordHasher = new PasswordHasher({ logN: 11 });
  const handler = new VerifyCredentialsHandler(new UserRepository(db), passwordHasher);
  const findSaved = async (id: SelectUser["id"]) => {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  };
  return { passwordHasher, handler, findSaved };
}

describe("VerifyCredentialsHandler", () => {
  it("returns the id of the user and keeps a current password hash", async () => {
    const { passwordHasher, handler, findSaved } = setup();
    const password = "correct-horse-battery-staple";
    await seedUser(db, { passwordHash: await passwordHasher.hash("password-of-another-user") });
    const user = await seedUser(db, { passwordHash: await passwordHasher.hash(password) });

    const result = await handler.execute({ email: user.email, password });

    assert(result.isOk);
    expect(result.value).toBe(user.id);
    expect(await findSaved(user.id)).toEqual(user);
  });

  it("replaces an outdated password hash of only the given user", async () => {
    const { passwordHasher, handler, findSaved } = setup();
    const outdatedPasswordHasher = new PasswordHasher({ logN: 10 });
    const password = "correct-horse-battery-staple";
    const anotherUser = await seedUser(db, {
      passwordHash: await outdatedPasswordHasher.hash("password-of-another-user"),
      version: Version.decode(1),
    });
    const user = await seedUser(db, {
      passwordHash: await outdatedPasswordHasher.hash(password),
      version: Version.decode(1),
    });

    const result = await handler.execute({ email: user.email, password });

    assert(result.isOk);
    expect(result.value).toBe(user.id);
    const savedUser = await findSaved(user.id);
    assert(savedUser);
    expect(savedUser).toEqual({
      ...user,
      passwordHash: expect.any(String),
      version: Version.decode(2),
      updatedAt: expect.any(Date),
    } satisfies SelectUser);
    expect(passwordHasher.needsRehash(savedUser.passwordHash)).toBe(false);
    expect(await passwordHasher.verify(password, savedUser.passwordHash)).toBe(true);
    expect(await findSaved(anotherUser.id)).toEqual(anotherUser);
  });

  it("returns InvalidCredentialsError for a wrong password and keeps an outdated hash", async () => {
    const { handler, findSaved } = setup();
    const outdatedPasswordHasher = new PasswordHasher({ logN: 10 });
    const user = await seedUser(db, {
      passwordHash: await outdatedPasswordHasher.hash("correct-horse-battery-staple"),
    });

    const result = await handler.execute({ email: user.email, password: "wrong-password" });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    expect(await findSaved(user.id)).toEqual(user);
  });

  it("returns InvalidCredentialsError for an unknown email after hashing the password", async () => {
    const { passwordHasher, handler } = setup();
    const password = "correct-horse-battery-staple";
    await seedUser(db, {
      email: Email.decode("known@test.io"),
      passwordHash: await passwordHasher.hash(password),
    });
    const verify = vi.spyOn(passwordHasher, "verify");

    const result = await handler.execute({ email: Email.decode("unknown@test.io"), password });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidCredentialsError);
    expect(verify.mock.calls).toEqual([[password, undefined]]);
  });
});
