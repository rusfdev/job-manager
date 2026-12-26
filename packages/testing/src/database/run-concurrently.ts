import { sql } from "drizzle-orm";
import { assert, vi } from "vitest";
import type { Database } from "@job-manager/database";

const WRITE_LOCK = sql.raw("7238945");

export async function runConcurrently<Results extends unknown[]>(
  db: Database,
  operations: [...{ [Index in keyof Results]: () => Promise<Results[Index]> }],
): Promise<Results>;
export async function runConcurrently(
  db: Database,
  operations: (() => Promise<unknown>)[],
): Promise<unknown[]> {
  const { options } = db.$client;
  options.max = Math.max(options.max, operations.length + 2);

  const running: Promise<unknown>[] = [];
  let finished = 0;
  const finish = () => {
    finished += 1;
  };

  await stopAfterWrite(db);
  try {
    const hasWritten = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${WRITE_LOCK})`);
      await operations.reduce(async (previous, operation) => {
        await previous;
        const result = operation();
        result.then(finish, finish);
        running.push(result);
        await vi.waitFor(async () =>
          assert(
            finished + (await countStopped(db)) >= running.length,
            `Operation ${running.length} has neither finished nor written anything`,
          ),
        );
      }, Promise.resolve());
      return finished < operations.length;
    });
    const results = await Promise.all(running);
    assert(hasWritten, "No operation has written anything: there is no race to check");
    return results;
  } finally {
    await Promise.allSettled(running);
    await db.execute(sql`drop function stop_after_write cascade`);
  }
}

function countStopped(db: Database): Promise<number> {
  return db.$count(
    sql`pg_stat_activity`,
    sql`datname = current_database() and backend_type = 'client backend' and wait_event_type = 'Lock'`,
  );
}

async function stopAfterWrite(db: Database): Promise<void> {
  await db.execute(sql`
    create function stop_after_write() returns trigger language plpgsql as $$
    begin
      perform pg_advisory_xact_lock_shared(${WRITE_LOCK});
      return null;
    end $$;

    do $$
    declare
      target regclass;
    begin
      for target in select format('%I.%I', schemaname, tablename) from pg_tables where schemaname = 'public'
      loop
        execute format('create trigger stop_after_write after insert or update or delete on %s for each statement execute function stop_after_write()', target);
      end loop;
    end $$;
  `);
}
