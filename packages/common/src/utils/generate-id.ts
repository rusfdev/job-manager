import { randomUUIDv7 } from "node:crypto";

export function generateId<T extends string>(): T {
  return randomUUIDv7() as T;
}
