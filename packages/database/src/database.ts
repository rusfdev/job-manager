import { drizzle } from "drizzle-orm/node-postgres";
import type { PgAsyncDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { relations } from "./relations.js";

export type Database = PgAsyncDatabase<PgQueryResultHKT, typeof relations>;

export type DatabaseConfig = {
  url: string;
};

export const createDatabase = (config: DatabaseConfig): Database => {
  return drizzle({
    connection: config.url,
    relations,
  });
};
