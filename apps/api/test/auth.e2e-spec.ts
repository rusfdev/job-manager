import { afterAll, describe, expect, it } from "vitest";
import { describeRoutes } from "./describe-routes.js";
import { createCredentials, startApi } from "./start-api.js";

const api = await startApi();

afterAll(() => api.close());

const INVALID_INPUT = { ...createCredentials(), email: "not-an-email" };

describeRoutes(api, "auth", {
  signUp: {
    isPublic: true,
    status: 204,
    success: async (client) => {
      expect(await client.auth.signUp(createCredentials())).toBeUndefined();
    },
    invalidInput: (client) => client.auth.signUp(INVALID_INPUT),
    errors: {
      EMAIL_ALREADY_EXISTS: (client) => client.auth.signUp(api.credentials),
    },
  },
  signIn: {
    isPublic: true,
    status: 204,
    success: async (client) => {
      expect(await client.auth.signIn(api.credentials)).toBeUndefined();
    },
    invalidInput: (client) => client.auth.signIn(INVALID_INPUT),
    errors: {
      INVALID_CREDENTIALS: (client) =>
        client.auth.signIn({ ...api.credentials, password: "wrong-password" }),
    },
  },
  signOut: {
    status: 204,
    success: async (client) => {
      expect(await client.auth.signOut()).toBeUndefined();
    },
  },
});

describe("body limit", () => {
  it.each(["application/octet-stream", "multipart/form-data; boundary=x"])(
    "answers 413 PAYLOAD_TOO_LARGE to 101 KB of %s",
    async (type) => {
      const response = await fetch(`${api.origin}/auth/sign-out`, {
        method: "POST",
        headers: { "content-type": type },
        body: new Uint8Array(101 * 1024),
      });

      expect(response.status).toBe(413);
      expect(await response.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
    },
  );
});

describe("throttler, 5 calls per route", () => {
  it.each<["signUp" | "signIn", number, number, string]>([
    ["signUp", 5, 400, "BAD_REQUEST"],
    ["signUp", 6, 429, "TOO_MANY_REQUESTS"],
    ["signIn", 4, 400, "BAD_REQUEST"],
    ["signIn", 5, 400, "BAD_REQUEST"],
    ["signIn", 6, 429, "TOO_MANY_REQUESTS"],
  ])("answers auth.%s call %i with %i %s", async (key, _nth, status, code) => {
    await api.expectError(api.anonymous.auth[key](INVALID_INPUT), code, status);
  });
});
