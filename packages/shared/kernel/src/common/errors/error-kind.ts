import type { ValueOf } from "type-fest";

export const ErrorKind = {
  VALIDATION: "validation",
  UNAUTHENTICATED: "unauthenticated",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "not_found",
  CONFLICT: "conflict",
  INTERNAL: "internal",
} as const;

export type ErrorKind = ValueOf<typeof ErrorKind>;
