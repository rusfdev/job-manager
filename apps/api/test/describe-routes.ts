import { isDefinedError } from "@orpc/client";
import type { AnyProcedureContract, InferSchemaInput, ProcedureContract } from "@orpc/contract";
import { assert, describe, expect, it } from "vitest";
import { contract } from "@job-manager/contract";
import type { Api, ApiClient } from "./start-api.js";

type Contract = typeof contract;

type Call = (client: ApiClient) => Promise<unknown>;

type RouteCases = {
  isPublic?: true;
  status: number;
  success: Call;
  invalidInput?: Call;
  notFound?: Call;
  errors?: Record<string, Call>;
};

type RequiredCases<Input, Errors> = ([Input] extends [void]
  ? { invalidInput?: never }
  : { invalidInput: Call }) &
  (Input extends { id: unknown } ? { notFound: Call } : { notFound?: never }) &
  ([keyof Errors] extends [never] ? { errors?: never } : { errors: Record<keyof Errors, Call> });

type ResourceCases<Resource> = {
  [Key in keyof Resource]: Resource[Key] extends ProcedureContract<
    infer Input,
    infer _,
    infer Errors
  >
    ? Omit<RouteCases, "invalidInput" | "notFound" | "errors"> &
        RequiredCases<InferSchemaInput<Input>, Errors>
    : never;
};

export function describeRoutes<Resource extends keyof Contract>(
  api: Api,
  resource: Resource,
  cases: ResourceCases<Contract[Resource]>,
) {
  const routes = Object.entries<AnyProcedureContract>(contract[resource]);

  for (const [key, procedure] of routes) {
    const route = (cases as Record<string, RouteCases>)[key];
    assert(route, `No cases for ${resource}.${key}`);
    describe(`${resource}.${key}`, () => describeRoute(api, procedure, route));
  }
}

function describeRoute(api: Api, procedure: AnyProcedureContract, route: RouteCases) {
  const { isPublic, status, success, invalidInput, notFound, errors } = route;
  const client = isPublic ? api.anonymous : api.client;

  it(`answers ${status} with the declared output`, async () => {
    await api.expectSuccess(success(client), status);
  });

  it.each(Object.keys(procedure["~orpc"].errorMap))("answers 400 %s", async (code) => {
    const call = errors?.[code];
    assert(call, `No case for ${code}`);
    const error = await api.expectError(call(client), code, 400);
    expect(isDefinedError(error)).toBe(true);
  });

  if (invalidInput) {
    it("answers 400 BAD_REQUEST to an invalid input", async () => {
      await api.expectError(invalidInput(client), "BAD_REQUEST", 400);
    });
  }

  if (notFound) {
    it("answers 404 NOT_FOUND to the id of a missing entity", async () => {
      await api.expectError(notFound(client), "NOT_FOUND", 404);
    });
  }

  if (!isPublic) {
    it("answers 401 UNAUTHORIZED without a session", async () => {
      await api.expectError(success(api.anonymous), "UNAUTHORIZED", 401);
    });
  }
}
