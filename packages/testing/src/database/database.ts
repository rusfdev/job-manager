import { randomBytes } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { reset } from "drizzle-seed";
import { inject } from "vitest";
import type { TestProject } from "vitest/node";
import { daysToMs } from "@job-manager/lib/time";
import { database, type Database, MIGRATIONS_FOLDER, schema } from "@job-manager/database";
import { env } from "../env.js";

const TEMPLATE_DATABASE_KEY = "template_database";
const DATABASE_PREFIX = "test";
const DATABASE_LIFETIME_MS = daysToMs(1);

declare module "vitest" {
  export interface ProvidedContext {
    [TEMPLATE_DATABASE_KEY]: string;
  }
}

export async function setupDatabase(project: TestProject): Promise<() => Promise<void>> {
  await dropOldDatabases();
  const template = await createTemplateDatabase();
  project.provide(TEMPLATE_DATABASE_KEY, template);
  return () => dropDatabasesWithPrefix(template);
}

export async function createDatabase(): Promise<Database> {
  const template = inject(TEMPLATE_DATABASE_KEY);
  const name = createDatabaseName(template);
  await withDatabase(env.TEST_DATABASE_URL, ({ $client }) =>
    $client.query(`create database ${name} template ${template}`),
  );
  return database({ url: getDatabaseUrl(name) });
}

export async function resetDatabase(db: Database) {
  await reset(db, schema);
}

async function createTemplateDatabase(): Promise<string> {
  const name = createDatabaseName(`${DATABASE_PREFIX}_${Date.now()}`);
  await withDatabase(env.TEST_DATABASE_URL, ({ $client }) => {
    return $client.query(`create database ${name}`);
  });
  try {
    await withDatabase(getDatabaseUrl(name), (db) =>
      migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    );
  } catch (error) {
    await dropDatabasesWithPrefix(name);
    throw error;
  }
  return name;
}

async function dropOldDatabases(): Promise<void> {
  const format = `^${DATABASE_PREFIX}_[0-9]{13}(_[0-9a-f]{8}){1,2}$`;
  const oldest = `${DATABASE_PREFIX}_${Date.now() - DATABASE_LIFETIME_MS}`;
  await dropDatabasesWhere(`datname ~ '${format}' and datname < '${oldest}'`);
}

async function dropDatabasesWithPrefix(prefix: string): Promise<void> {
  await dropDatabasesWhere(`starts_with(datname, '${prefix}')`);
}

async function dropDatabasesWhere(condition: string): Promise<void> {
  await withDatabase(env.TEST_DATABASE_URL, async ({ $client }) => {
    const { rows } = await $client.query<{ datname: string }>(
      `select datname from pg_database where ${condition}`,
    );
    await Promise.all(
      rows.map(({ datname }) => $client.query(`drop database if exists ${datname} with (force)`)),
    );
  });
}

async function withDatabase(
  url: string,
  run: (db: ReturnType<typeof database>) => Promise<unknown>,
): Promise<void> {
  const db = database({ url });
  try {
    await run(db);
  } finally {
    await db.$client.end();
  }
}

function createDatabaseName(prefix: string): string {
  return `${prefix}_${randomBytes(4).toString("hex")}`;
}

function getDatabaseUrl(name: string): string {
  return new URL(`/${name}`, env.TEST_DATABASE_URL).href;
}
