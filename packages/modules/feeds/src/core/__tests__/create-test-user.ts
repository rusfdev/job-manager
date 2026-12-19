import { generateId } from "@job-manager/lib";
import { AggregateVersion } from "@job-manager/common";
import { Email } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/users";
import { type Database, users } from "@job-manager/database";

export async function createTestUser(db: Database): Promise<UserId> {
  const id = generateId<UserId>();
  await db.insert(users).values({
    id,
    email: Email.parse(`${id}@test.io`),
    passwordHash: "password-hash",
    version: AggregateVersion.decode(1),
  });
  return id;
}
