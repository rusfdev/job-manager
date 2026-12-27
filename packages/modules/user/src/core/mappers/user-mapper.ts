import { toIsoDateTime } from "@job-manager/lib/time";
import { User } from "@job-manager/contract";
import type { SelectUser } from "@job-manager/database";

export function toUser(row: SelectUser): User {
  return User.decode({
    id: row.id,
    email: row.email,
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}
