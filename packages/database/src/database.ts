import { drizzle } from "drizzle-orm/node-postgres";
import { relations } from "./relations.js";

export type DatabaseConfig = {
  url: string;
};

export const database = (config: DatabaseConfig) =>
  drizzle({
    connection: config.url,
    relations,
  });

export type Database = ReturnType<typeof database>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
