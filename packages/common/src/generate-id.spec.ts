import { expect, it } from "vitest";
import { UserId } from "@job-manager/contract";
import { generateId } from "./generate-id.js";

it("generates an id that passes the schema of an id", () => {
  const id = generateId();
  expect(UserId.safeParse(id).success).toBe(true);
});
