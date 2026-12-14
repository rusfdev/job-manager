import { z } from "zod";

export const ErrorKind = z
  .enum(["validation", "unauthenticated", "forbidden", "not_found", "conflict", "internal"])
  .meta({ id: "ErrorKind" });

export type ErrorKind = z.infer<typeof ErrorKind>;
