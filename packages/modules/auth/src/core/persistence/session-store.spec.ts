import { AuthenticationStorage, type SessionRecord } from "@nestjs/authentication";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { Actor } from "@job-manager/contract";
import { type Database, type SelectSession, sessions } from "@job-manager/database";
import { createDatabase, resetDatabase, seedUser } from "@job-manager/testing";
import { seedSession } from "../__tests__/seed-session.js";
import { SessionStore } from "./session-store.js";

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(() => resetDatabase(db));

async function setup() {
  const [user, secondUser] = await Promise.all([seedUser(db), seedUser(db)]);
  const storage = new AuthenticationStorage();
  const store = new SessionStore(db, storage);
  const findSession = async (id: string) => {
    const [row] = await db.select().from(sessions).where(eq(sessions.id, id));
    return row;
  };
  return { user, secondUser, storage, store, findSession };
}

describe("SessionStore", () => {
  it("registers itself as the session store", async () => {
    const { storage, store } = await setup();

    expect(storage.sessions).toBe(store);
  });

  it("returns the given session with the actor of its user", async () => {
    const { user, secondUser, store } = await setup();
    await seedSession(db, { userId: secondUser.id });
    const session = await seedSession(db, { userId: user.id });

    const found = await store.getSession(session.id);

    expect(found).toEqual({
      ...session,
      extra: { actor: Actor.decode({ id: user.id }) },
    } satisfies SessionRecord);
    expect(await db.$count(sessions)).toBe(2);
  });

  it("returns undefined for a missing session", async () => {
    const { store } = await setup();

    const found = await store.getSession(generateId());

    expect(found).toBeUndefined();
    expect(await db.$count(sessions)).toBe(0);
  });

  it("saves a new session and deletes only the sessions that expired before it was created", async () => {
    const { user, secondUser, store, findSession } = await setup();
    const createdAt = new Date("2026-01-15T12:00:00Z");
    const expiredSession = await seedSession(db, {
      userId: secondUser.id,
      expiresAt: new Date("2026-01-15T11:59:59.999Z"),
    });
    const expiringNowSession = await seedSession(db, { userId: user.id, expiresAt: createdAt });
    const newSession: SelectSession = {
      id: generateId(),
      userId: user.id,
      createdAt,
      lastActiveAt: new Date("2026-01-15T12:00:01Z"),
      expiresAt: new Date("2026-01-29T12:00:00Z"),
    };

    await store.createSession(newSession);

    expect(await findSession(newSession.id)).toEqual(newSession);
    expect(await findSession(expiringNowSession.id)).toEqual(expiringNowSession);
    expect(await findSession(expiredSession.id)).toBeUndefined();
    expect(await db.$count(sessions)).toBe(2);
  });

  it("moves the last activity of only the given session forward", async () => {
    const { user, store, findSession } = await setup();
    const lastActiveAt = new Date("2026-01-02T00:00:00Z");
    const newLastActiveAt = new Date("2026-01-02T00:00:00.001Z");
    const secondSession = await seedSession(db, { userId: user.id, lastActiveAt });
    const session = await seedSession(db, { userId: user.id, lastActiveAt });

    await store.touchSession(session.id, newLastActiveAt);

    expect(await findSession(session.id)).toEqual({
      ...session,
      lastActiveAt: newLastActiveAt,
    } satisfies SelectSession);
    expect(await findSession(secondSession.id)).toEqual(secondSession);
    expect(await db.$count(sessions)).toBe(2);
  });

  it("does not move the last activity back", async () => {
    const { user, store, findSession } = await setup();
    const session = await seedSession(db, {
      userId: user.id,
      lastActiveAt: new Date("2026-01-02T00:00:00Z"),
    });

    await store.touchSession(session.id, new Date("2026-01-01T23:59:59.999Z"));

    expect(await findSession(session.id)).toEqual(session);
    expect(await db.$count(sessions)).toBe(1);
  });

  it("deletes only the given session and returns true", async () => {
    const { user, store, findSession } = await setup();
    const secondSession = await seedSession(db, { userId: user.id });
    const session = await seedSession(db, { userId: user.id });

    const isDeleted = await store.deleteSession(session.id);

    expect(isDeleted).toBe(true);
    expect(await findSession(session.id)).toBeUndefined();
    expect(await findSession(secondSession.id)).toEqual(secondSession);
    expect(await db.$count(sessions)).toBe(1);
  });

  it("returns false when the session to delete is missing", async () => {
    const { user, store, findSession } = await setup();
    const session = await seedSession(db, { userId: user.id });

    const isDeleted = await store.deleteSession(generateId());

    expect(isDeleted).toBe(false);
    expect(await findSession(session.id)).toEqual(session);
    expect(await db.$count(sessions)).toBe(1);
  });

  it("lists only the sessions of the given user", async () => {
    const { user, secondUser, store } = await setup();
    const firstSession = await seedSession(db, { userId: user.id });
    const secondSession = await seedSession(db, { userId: user.id });
    await seedSession(db, { userId: secondUser.id });

    const listed = await store.listUserSessions(user.id);

    expect(listed).toHaveLength(2);
    expect(new Set(listed)).toEqual(new Set<SessionRecord>([firstSession, secondSession]));
    expect(await db.$count(sessions)).toBe(3);
  });

  it("deletes only the sessions of the given user", async () => {
    const { user, secondUser, store, findSession } = await setup();
    const firstSession = await seedSession(db, { userId: user.id });
    const secondSession = await seedSession(db, { userId: user.id });
    const secondUserSession = await seedSession(db, { userId: secondUser.id });

    await store.deleteUserSessions(user.id);

    expect(await findSession(firstSession.id)).toBeUndefined();
    expect(await findSession(secondSession.id)).toBeUndefined();
    expect(await findSession(secondUserSession.id)).toEqual(secondUserSession);
    expect(await db.$count(sessions)).toBe(1);
  });
});
