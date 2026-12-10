import { expect, it } from "vitest";
import { defineIdSchema } from "./define-id-schema.js";
import { generateId } from "./generate-id.js";

it("generates an id that passes the schema from defineIdSchema", () => {
  const id = generateId();
  expect(defineIdSchema("TestId").safeParse(id).success).toBe(true);
});
