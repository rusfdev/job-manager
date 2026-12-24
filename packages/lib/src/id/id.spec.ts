import { v4 } from "uuid";
import { expect, it } from "vitest";
import { defineId, generateId } from "./id.js";

const TestId = defineId<"TestId">();

it("generates an id that passes the schema of an id", () => {
  const id = generateId();
  expect(TestId.safeParse(id).success).toBe(true);
});

it("rejects a UUID of another version", () => {
  expect(TestId.safeParse(v4()).success).toBe(false);
});
