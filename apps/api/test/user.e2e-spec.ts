import { afterAll, expect } from "vitest";
import { describeRoutes } from "./describe-routes.js";
import { startApi } from "./start-api.js";

const api = await startApi();

afterAll(() => api.close());

describeRoutes(api, "user", {
  me: {
    status: 200,
    success: async (client) => {
      expect(await client.user.me()).toEqual({
        id: expect.any(String),
        email: api.credentials.email,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    },
  },
});
