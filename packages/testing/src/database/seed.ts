import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { Email, Version } from "@job-manager/contract";
import { type Database, type InsertUser, type SelectUser, users } from "@job-manager/database";

export async function seedUser(
  db: Database,
  insert: Partial<InsertUser> = {},
): Promise<SelectUser> {
  const id = insert.id ?? generateId();

  const [row] = await db
    .insert(users)
    .values({
      id,
      email: Email.decode(`${id}@test.io`),
      passwordHash: "password-hash",
      version: Version.decode(1),
      ...insert,
    })
    .returning();

  assert(row);
  return row;
}
