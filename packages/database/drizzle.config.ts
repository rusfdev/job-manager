/// <reference types="node" />
import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

const ENV_FILE = "../../.env";

if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
