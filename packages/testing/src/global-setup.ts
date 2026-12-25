import type { TestProject } from "vitest/node";
import { setupDatabase } from "./database/database.js";

type Cleanup = () => Promise<void>;

export default async function globalSetup(project: TestProject): Promise<Cleanup> {
  const dropDatabase = await setupDatabase(project);

  return async () => {
    await dropDatabase();
  };
}
