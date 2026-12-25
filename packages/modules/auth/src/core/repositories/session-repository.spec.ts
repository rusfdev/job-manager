import { AuthenticationStorage, type SessionRecord } from "@nestjs/authentication";
import { beforeAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import type { Database } from "@job-manager/database";
import { createTestDatabase } from "@job-manager/database/testing";
import { createTestUser } from "../__tests__/create-test-user.js";
import { SessionRepository } from "./session-repository.js";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");
const ACTIVE_AT = new Date("2026-01-02T00:00:00.000Z");
const EXPIRES_AT = new Date("2026-01-15T00:00:00.000Z");
const AFTER_EXPIRY = new Date("2026-01-16T00:00:00.000Z");

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
}, 30_000);

function createRecord(userId: string, props: Partial<SessionRecord> = {}): SessionRecord {
  return {
    id: generateId(),
    userId,
    createdAt: CREATED_AT,
    expiresAt: EXPIRES_AT,
    lastActiveAt: CREATED_AT,
    ...props,
  };
}

async function setup() {
  const userId = await createTestUser(db);
  const sessions = new SessionRepository(db, new AuthenticationStorage());
  return { userId, sessions };
}

describe("SessionRepository", () => {
  it("registers itself as the session store", () => {
    const storage = new AuthenticationStorage();

    const sessions = new SessionRepository(db, storage);

    expect(storage.sessions).toBe(sessions);
  });

  it("restores a created session with the actor of its user", async () => {
    const { userId, sessions } = await setup();
    const record = createRecord(userId);

    await sessions.createSession(record);

    expect(await sessions.getSession(record.id)).toEqual({
      ...record,
      extra: { actor: { id: userId } },
    });
  });

  it("returns undefined for a missing session", async () => {
    const { sessions } = await setup();

    expect(await sessions.getSession(generateId())).toBeUndefined();
  });

  it("deletes only the expired sessions when a new one is created", async () => {
    const { userId, sessions } = await setup();
    const expired = createRecord(userId);
    const active = createRecord(userId, { expiresAt: AFTER_EXPIRY });
    await sessions.createSession(expired);
    await sessions.createSession(active);
    const added = createRecord(userId, {
      createdAt: AFTER_EXPIRY,
      expiresAt: new Date("2026-01-30T00:00:00.000Z"),
    });

    await sessions.createSession(added);

    expect(await sessions.getSession(expired.id)).toBeUndefined();
    expect(await sessions.getSession(active.id)).toBeDefined();
    expect(await sessions.getSession(added.id)).toBeDefined();
  });
});

describe("SessionRepository changes", () => {
  it("moves the last activity only forward", async () => {
    const { userId, sessions } = await setup();
    const record = createRecord(userId);
    await sessions.createSession(record);

    await sessions.touchSession(record.id, ACTIVE_AT);
    await sessions.touchSession(record.id, CREATED_AT);

    expect(await sessions.getSession(record.id)).toMatchObject({ lastActiveAt: ACTIVE_AT });
  });

  it("does not bring a deleted session back when it is touched", async () => {
    const { userId, sessions } = await setup();
    const record = createRecord(userId);
    await sessions.createSession(record);
    await sessions.deleteSession(record.id);

    await sessions.touchSession(record.id, ACTIVE_AT);

    expect(await sessions.getSession(record.id)).toBeUndefined();
  });

  it("deletes a session and tells whether this call deleted it", async () => {
    const { userId, sessions } = await setup();
    const record = createRecord(userId);
    await sessions.createSession(record);

    expect(await sessions.deleteSession(record.id)).toBe(true);
    expect(await sessions.deleteSession(record.id)).toBe(false);
    expect(await sessions.getSession(record.id)).toBeUndefined();
  });

  it("lists and deletes the sessions of one user", async () => {
    const { userId, sessions } = await setup();
    const first = createRecord(userId);
    const second = createRecord(userId);
    const ofAnotherUser = createRecord(await createTestUser(db));
    await sessions.createSession(first);
    await sessions.createSession(second);
    await sessions.createSession(ofAnotherUser);

    const listed = await sessions.listUserSessions(userId);
    expect(new Set(listed.map(({ id }) => id))).toEqual(new Set([first.id, second.id]));

    await sessions.deleteUserSessions(userId);

    expect(await sessions.listUserSessions(userId)).toEqual([]);
    expect(await sessions.getSession(ofAnotherUser.id)).toBeDefined();
  });
});
