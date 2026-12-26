import { toIsoDateTime } from "@job-manager/lib/time";
import { User as UserResponse, Version } from "@job-manager/contract";
import type { InsertUser, SelectUser } from "@job-manager/database";
import { User } from "../domain/user.js";

export function toUserResponse(row: SelectUser): UserResponse {
  return UserResponse.decode({
    id: row.id,
    email: row.email,
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}

export function toUserAggregate(row: SelectUser): User {
  return User.restore({
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    version: row.version,
  });
}

export function toUserRow(user: User): InsertUser {
  return {
    id: user.id,
    email: user.email,
    passwordHash: user.passwordHash,
    version: Version.decode(user.version + 1),
  };
}
