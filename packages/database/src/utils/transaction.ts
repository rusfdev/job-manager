import type { Result } from "@job-manager/lib/result";
import type { Database, Transaction } from "../database.js";

class Rollback<R> extends Error {
  constructor(readonly result: R) {
    super("Transaction rolled back");
  }
}

export async function transaction<R extends Result>(
  db: Database,
  run: (tx: Transaction) => Promise<R>,
): Promise<R> {
  try {
    return await db.transaction(async (tx) => {
      const result = await run(tx);
      if (!result.isOk) throw new Rollback(result);
      return result;
    });
  } catch (error) {
    if (error instanceof Rollback) return error.result;
    throw error;
  }
}
