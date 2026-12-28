import { describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import { Email, type User, type UserId } from "@job-manager/contract";
import type { SelectUser } from "@job-manager/database";
import { toUser } from "./user-mapper.js";

describe("toUser", () => {
  it("returns the user without the password hash and with dates as ISO strings", () => {
    const row: SelectUser = {
      id: generateId<UserId>(),
      email: Email.decode("me@test.io"),
      passwordHash: "secret-password-hash",
      createdAt: new Date("2026-01-02T03:04:05.678Z"),
      updatedAt: new Date("2026-02-03T04:05:06.789Z"),
    };

    const user = toUser(row);

    expect(user).toEqual({
      id: row.id,
      email: row.email,
      createdAt: IsoDateTime.decode("2026-01-02T03:04:05.678Z"),
      updatedAt: IsoDateTime.decode("2026-02-03T04:05:06.789Z"),
    } satisfies User);
  });
});
