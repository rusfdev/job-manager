import { v7 } from "uuid";
import { z } from "zod";

export const defineId = <T extends PropertyKey>() => z.uuidv7().brand<T, "inout">();

export function generateId<T extends string>(): T {
  return v7() as T;
}
