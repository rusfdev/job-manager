import { drizzle } from "drizzle-orm/node-postgres";
import type { PgAsyncDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { relations } from "./relations.js";

export type DatabaseConfig = {
  url: string;
};

export const createDatabase = (config: DatabaseConfig) =>
  drizzle({
    connection: config.url,
    relations,
  });

export type Database = PgAsyncDatabase<PgQueryResultHKT, typeof relations>;
