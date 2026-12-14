import { v7 } from "uuid";

export function generateId<T extends string>(): T {
  return v7() as T;
}
