import { afterAll, describe, expect, it } from "vitest";
import { createCredentials, startApi } from "./start-api.js";

const api = await startApi();

afterAll(() => api.close());

describe("cross-origin request", () => {
  it.each([
    ["sign-up", createCredentials()],
    ["sign-in", api.credentials],
  ])("answers 403 FORBIDDEN to %s and sets no cookie", async (path, body) => {
    const response = await fetch(`${api.origin}/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "origin": "https://other.example" },
      body: JSON.stringify(body),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "FORBIDDEN" });
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
