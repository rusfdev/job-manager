import { expect, it } from "vitest";
import { defineId } from "./define-id.js";
import { generateId } from "./generate-id.js";

it("generates an id that passes the schema from defineId", () => {
  const id = generateId();
  expect(defineId("TestId").safeParse(id).success).toBe(true);
});
