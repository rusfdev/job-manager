import { isDrizzleQueryError } from "./is-drizzle-query-error.js";

const UNIQUE_VIOLATION = "23505";

export function isUniqueConstraintError(e: unknown): boolean {
  return isDrizzleQueryError(e) && hasCode(e.cause, UNIQUE_VIOLATION);
}

function hasCode(cause: unknown, code: string): boolean {
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === code;
}
