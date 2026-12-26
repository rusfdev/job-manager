import type { SetRequired } from "type-fest";
import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import {
  type Database,
  type InsertSession,
  type SelectSession,
  sessions,
} from "@job-manager/database";

export async function seedSession(
  db: Database,
  session: SetRequired<Partial<InsertSession>, "userId">,
): Promise<SelectSession> {
  const [row] = await db
    .insert(sessions)
    .values({
      id: generateId(),
      createdAt: new Date("2026-01-01T00:00:00Z"),
      lastActiveAt: new Date("2026-01-02T00:00:00Z"),
      expiresAt: new Date("2026-01-15T00:00:00Z"),
      ...session,
    })
    .returning();
  assert(row);
  return row;
}
