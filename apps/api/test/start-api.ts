import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { Test } from "@nestjs/testing";
import { createORPCClient, ORPCError, safe } from "@orpc/client";
import type { RouterContractClient } from "@orpc/contract";
import { ResponseValidationLinkPlugin } from "@orpc/contract/plugins";
import type { JsonifiedClient } from "@orpc/openapi";
import { OpenAPILink } from "@orpc/openapi/fetch";
import request from "supertest";
import { expect } from "vitest";
import { contract } from "@job-manager/contract";
import { AppModule } from "../src/app.module.js";

export type ApiClient = JsonifiedClient<RouterContractClient<typeof contract>>;

export type Api = Awaited<ReturnType<typeof startApi>>;

export const createCredentials = () => ({
  email: `e2e-${randomUUID()}@example.com`,
  password: "correct-horse-battery-staple",
});

export async function startApi() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication();
  await app.listen(0, "127.0.0.1");
  const origin = await app.getUrl();

  const credentials = createCredentials();
  const signUp = await request(app.getHttpServer() as Server)
    .post("/auth/sign-up")
    .send(credentials)
    .expect(204);
  const cookie = signUp
    .get("Set-Cookie")
    ?.flatMap((value) => value.split(";", 1))
    .join("; ");

  let lastStatus: number | undefined;

  const createClient = (headers: { cookie?: string | undefined }): ApiClient =>
    createORPCClient(
      new OpenAPILink(contract, {
        origin,
        headers,
        plugins: [new ResponseValidationLinkPlugin(contract)],
        transportInterceptors: [
          async ({ next }) => {
            const response = await next();
            lastStatus = response.status;
            return response;
          },
        ],
      }),
    );

  return {
    origin,
    credentials,
    client: createClient({ cookie }),
    anonymous: createClient({}),
    close: () => app.close(),
    expectSuccess: async (call: Promise<unknown>, status: number) => {
      await call;
      expect(lastStatus).toBe(status);
    },
    expectError: async (call: Promise<unknown>, code: string, status: number) => {
      const { error } = await safe(call);
      expect(error).toBeInstanceOf(ORPCError);
      expect(error).toMatchObject({ code });
      expect(lastStatus).toBe(status);
      return error;
    },
  };
}
