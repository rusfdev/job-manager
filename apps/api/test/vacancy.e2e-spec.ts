import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/common";
import type { VacancyId } from "@job-manager/contract";
import { describeRoutes } from "./describe-routes.js";
import { startApi } from "./start-api.js";

const api = await startApi();
const { vacancy: vacancies } = api.client;

afterAll(() => api.close());

const createInput = () => ({
  url: `https://example.com/jobs/${randomUUID()}`,
  position: "Backend developer",
  description: "Build and run the API.",
});

const createVacancy = () => vacancies.create(createInput());

const createVacancyId = async () => {
  const { id } = await createVacancy();
  return { id };
};

describe("vacancy.list items", () => {
  it("answer 400 BAD_REQUEST to a malformed cursor", async () => {
    await api.expectError(vacancies.list({ cursor: "not-an-id" as VacancyId }), "BAD_REQUEST", 400);
  });

  it("are empty for a new user", async () => {
    expect(await vacancies.list()).toEqual({
      items: [],
      nextCursor: null,
    });
  });

  it("are all returned once, newest first, by following the next cursor", async () => {
    const created = [await createVacancy(), await createVacancy(), await createVacancy()];

    const first = await vacancies.list({ limit: 2 });
    const second = await vacancies.list({
      limit: 2,
      cursor: first.nextCursor ?? undefined,
    });

    expect(first.items).toHaveLength(2);
    expect([...first.items, ...second.items]).toEqual(created.toReversed());
    expect(second.nextCursor).toBeNull();
  });

  it("are ten at most without a limit", async () => {
    await Promise.all(Array.from({ length: 11 }, createVacancy));

    const { items, nextCursor } = await vacancies.list();

    expect(items).toHaveLength(10);
    expect(nextCursor).toBe(items.at(-1)?.id);
  });

  it("are only the matching vacancies with a status filter", async () => {
    await createVacancy();
    const applied = await vacancies.transition({
      ...(await createVacancyId()),
      transition: "apply",
    });

    const { items } = await vacancies.list({ status: "applied" });

    expect(items).toEqual([applied]);
  });
});

describe("vacancy.delete", () => {
  it("removes the vacancy from the list", async () => {
    const kept = await createVacancy();
    const { id } = await createVacancy();

    await vacancies.delete({ id });

    const { items } = await vacancies.list({ limit: 1 });
    expect(items).toEqual([kept]);
  });
});

describeRoutes(api, "vacancy", {
  list: {
    status: 200,
    success: async (client) => {
      const vacancy = await createVacancy();
      const { items } = await client.vacancy.list();
      expect(items).toContainEqual(vacancy);
    },
    invalidInput: (client) => client.vacancy.list({ limit: 0 }),
  },
  create: {
    status: 201,
    success: async (client) => {
      const input = createInput();
      const url = `${input.url.replace("://", "://www.")}/?utm_source=e2e#apply`;
      const vacancy = await client.vacancy.create({ ...input, url });
      expect(vacancy).toMatchObject({ ...input, status: "new" });
    },
    invalidInput: (client) =>
      client.vacancy.create({ ...createInput(), url: "http://example.com/jobs/1" }),
    errors: {
      VACANCY_ALREADY_EXISTS: async (client) => {
        const { url } = await createVacancy();
        return client.vacancy.create({ ...createInput(), url });
      },
      INVALID_VACANCY_POST: (client) =>
        client.vacancy.create({
          ...createInput(),
          description: "<script>aaaaaaaaaaaa</script>",
        }),
    },
  },
  delete: {
    status: 204,
    success: async (client) => {
      expect(await client.vacancy.delete(await createVacancyId())).toBeUndefined();
    },
    invalidInput: (client) => client.vacancy.delete({ id: "not-an-id" as VacancyId }),
    notFound: (client) => client.vacancy.delete({ id: generateId() }),
  },
  transition: {
    status: 200,
    success: async (client) => {
      const { id, createdAt, updatedAt } = await createVacancy();
      const vacancy = await client.vacancy.transition({
        id,
        transition: "apply",
      });
      expect(vacancy).toMatchObject({ id, status: "applied", createdAt });
      expect(vacancy.updatedAt).not.toBe(updatedAt);
    },
    invalidInput: (client) =>
      client.vacancy.transition({
        id: "not-an-id" as VacancyId,
        transition: "apply",
      }),
    notFound: (client) => client.vacancy.transition({ id: generateId(), transition: "apply" }),
    errors: {
      INVALID_VACANCY_TRANSITION: async (client) =>
        client.vacancy.transition({
          ...(await createVacancyId()),
          transition: "accept_offer",
        }),
    },
  },
});
