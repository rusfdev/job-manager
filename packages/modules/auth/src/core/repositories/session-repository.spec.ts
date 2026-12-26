import { AuthenticationStorage, type SessionRecord } from "@nestjs/authentication";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { Actor } from "@job-manager/contract";
import { type Database, type SelectSession, sessions } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedSession } from "../__tests__/seed-session.js";
import { SessionRepository } from "./session-repository.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

function setup() {
  const storage = new AuthenticationStorage();
  const repository = new SessionRepository(db, storage);
  const findAllSaved = async () => new Set(await db.select().from(sessions));
  return { storage, repository, findAllSaved };
}

describe("SessionRepository", () => {
  it("registers itself as the session store", () => {
    const { storage, repository } = setup();

    expect(storage.sessions).toBe(repository);
  });

  it("returns the session with the actor of its user", async () => {
    const { repository } = setup();
    const anotherUser = await seedUser(db);
    await seedSession(db, { userId: anotherUser.id });
    const user = await seedUser(db);
    const session = await seedSession(db, {
      userId: user.id,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      lastActiveAt: new Date("2026-01-02T00:00:00Z"),
      expiresAt: new Date("2026-01-15T00:00:00Z"),
    });

    const found = await repository.getSession(session.id);

    expect(found).toEqual({
      ...session,
      extra: { actor: Actor.decode({ id: user.id }) },
    } satisfies SessionRecord);
  });

  it("returns undefined for a missing session", async () => {
    const { repository } = setup();

    const found = await repository.getSession(generateId());

    expect(found).toBeUndefined();
  });

  it("deletes only the sessions that expired before the new one is created", async () => {
    const { repository, findAllSaved } = setup();
    const user = await seedUser(db);
    await seedSession(db, { userId: user.id, expiresAt: new Date("2026-01-15T11:59:59.999Z") });
    const expiringNow = await seedSession(db, {
      userId: user.id,
      expiresAt: new Date("2026-01-15T12:00:00Z"),
    });
    const newSession: SelectSession = {
      id: generateId(),
      userId: user.id,
      createdAt: new Date("2026-01-15T12:00:00Z"),
      lastActiveAt: new Date("2026-01-15T12:00:01Z"),
      expiresAt: new Date("2026-01-29T12:00:00Z"),
    };

    await repository.createSession(newSession);

    expect(await findAllSaved()).toEqual(new Set([expiringNow, newSession]));
  });

  it("moves the last activity of only the given session forward", async () => {
    const { repository, findAllSaved } = setup();
    const user = await seedUser(db);
    const lastActiveAt = new Date("2026-01-02T00:00:00Z");
    const newLastActiveAt = new Date("2026-01-02T00:00:00.001Z");
    const anotherSession = await seedSession(db, { userId: user.id, lastActiveAt });
    const session = await seedSession(db, { userId: user.id, lastActiveAt });

    await repository.touchSession(session.id, newLastActiveAt);

    expect(await findAllSaved()).toEqual(
      new Set<SelectSession>([anotherSession, { ...session, lastActiveAt: newLastActiveAt }]),
    );
  });

  it("does not move the last activity back", async () => {
    const { repository, findAllSaved } = setup();
    const user = await seedUser(db);
    const session = await seedSession(db, {
      userId: user.id,
      lastActiveAt: new Date("2026-01-02T00:00:00Z"),
    });

    await repository.touchSession(session.id, new Date("2026-01-01T23:59:59.999Z"));

    expect(await findAllSaved()).toEqual(new Set([session]));
  });

  it("deletes only the given session and returns true", async () => {
    const { repository, findAllSaved } = setup();
    const user = await seedUser(db);
    const anotherSession = await seedSession(db, { userId: user.id });
    const session = await seedSession(db, { userId: user.id });

    const isDeleted = await repository.deleteSession(session.id);

    expect(isDeleted).toBe(true);
    expect(await findAllSaved()).toEqual(new Set([anotherSession]));
  });

  it("returns false when the session to delete is missing", async () => {
    const { repository } = setup();

    const isDeleted = await repository.deleteSession(generateId());

    expect(isDeleted).toBe(false);
  });

  it("lists only the sessions of the given user", async () => {
    const { repository } = setup();
    const user = await seedUser(db);
    const anotherUser = await seedUser(db);
    const firstSession = await seedSession(db, { userId: user.id });
    const secondSession = await seedSession(db, { userId: user.id });
    await seedSession(db, { userId: anotherUser.id });

    const listed = await repository.listUserSessions(user.id);

    expect(new Set(listed)).toEqual(new Set<SessionRecord>([firstSession, secondSession]));
  });

  it("deletes only the sessions of the given user", async () => {
    const { repository, findAllSaved } = setup();
    const user = await seedUser(db);
    const anotherUser = await seedUser(db);
    await seedSession(db, { userId: user.id });
    await seedSession(db, { userId: user.id });
    const sessionOfAnotherUser = await seedSession(db, { userId: anotherUser.id });

    await repository.deleteUserSessions(user.id);

    expect(await findAllSaved()).toEqual(new Set([sessionOfAnotherUser]));
  });
});
