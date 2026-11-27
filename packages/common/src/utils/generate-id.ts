import { randomUUIDv7 } from "crypto";

export function generateId<T extends string>(): T {
  return randomUUIDv7() as T;
}
