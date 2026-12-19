import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "../database.js";
import { relations } from "../relations.js";

const MIGRATIONS_FOLDER = fileURLToPath(new URL("../../drizzle", import.meta.url));

export async function createTestDatabase(): Promise<Database> {
  const db = drizzle({ client: new PGlite(), relations });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}
