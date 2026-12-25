import { generateId } from "@job-manager/lib/id";
import { Email, type UserId, Version } from "@job-manager/contract";
import { type Database, users } from "@job-manager/database";

export async function createTestUser(db: Database): Promise<UserId> {
  const id = generateId<UserId>();
  await db.insert(users).values({
    id,
    email: Email.decode(`${id}@test.io`),
    passwordHash: "password-hash",
    version: Version.decode(1),
  });
  return id;
}
