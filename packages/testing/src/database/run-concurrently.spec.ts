import { type SQL, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, expectTypeOf, it } from "vitest";
import type { Database } from "@job-manager/database";
import { createDatabase } from "./database.js";
import { runConcurrently } from "./run-concurrently.js";

type Command = () => Promise<boolean>;
type LockableCommand = (lock?: SQL, isolationLevel?: "serializable") => Command;
type Outcome = { succeeded: number; state: unknown };
type Rule = {
  rule: string;
  lock: SQL;
  commands: LockableCommand[];
  state: SQL;
  broken: Outcome;
  kept: Outcome;
};

let db: Database;

beforeAll(async () => {
  db = await createDatabase();
});

beforeEach(async () => {
  await db.execute(sql`
    drop table if exists accounts, products, links, orders, items, payments, members, doctors;
    create table accounts (balance int);
    create table products (stock int);
    create table links (url text unique);
    create table orders (status text, total int);
    create table items (price int);
    create table payments (id serial);
    create table members (id serial);
    create table doctors (id int, on_call boolean);
    insert into accounts values (100);
    insert into products values (3);
    insert into orders values ('new', 10);
    insert into items values (10);
    insert into members select from generate_series(1, 4);
    insert into doctors values (1, true), (2, true);
  `);
});

async function read(query: SQL, connection: Pick<Database, "execute"> = db): Promise<unknown> {
  const { rows } = await connection.execute<{ value: unknown }>(query);
  return rows[0]?.value;
}

function readThenWrite(
  query: SQL,
  isAllowed: (value: number) => boolean,
  write: (value: number) => SQL,
): LockableCommand {
  return (lock, isolationLevel) => () =>
    db.transaction(
      async (tx) => {
        if (lock) await tx.execute(lock);
        const value = Number(await read(query, tx));
        if (!isAllowed(value)) return false;
        await tx.execute(write(value));
        return true;
      },
      { isolationLevel: isolationLevel ?? "read committed" },
    );
}

function writeAtOnce(query: SQL): Command {
  return async () => (await read(sql`${query} returning 1 as value`)) === 1;
}

function repeat<T>(times: number, command: T): T[] {
  return Array.from({ length: times }, () => command);
}

async function run(commands: Command[], state: SQL): Promise<Outcome> {
  const results = await runConcurrently(db, commands);
  const succeeded = results.filter(Boolean).length;
  return { succeeded, state: await read(state) };
}

const withdraw = (amount: number) =>
  readThenWrite(
    sql`select balance as value from accounts`,
    (balance) => balance >= amount,
    (balance) => sql`update accounts set balance = ${balance - amount}`,
  );

const withdrawByDecrement = (amount: number) =>
  readThenWrite(
    sql`select balance as value from accounts`,
    (balance) => balance >= amount,
    () => sql`update accounts set balance = balance - ${amount}`,
  );

const buy = readThenWrite(
  sql`select stock as value from products`,
  (stock) => stock > 0,
  () => sql`update products set stock = stock - 1`,
);

const buyAtOnce = writeAtOnce(sql`update products set stock = stock - 1 where stock > 0`);

const pay = readThenWrite(
  sql`select count(*) as value from orders where status = 'new'`,
  (newOrders) => newOrders === 1,
  () => sql`
    with paid as (update orders set status = 'paid') insert into payments default values`,
);

const joinGroup = readThenWrite(
  sql`select count(*) as value from members`,
  (members) => members < 5,
  () => sql`insert into members default values`,
);

const leaveCall = (doctorId: number) =>
  readThenWrite(
    sql`select count(*) as value from doctors where on_call`,
    (doctors) => doctors > 1,
    () => sql`update doctors set on_call = false where id = ${doctorId}`,
  );

const addToOrder = (amount: number) =>
  readThenWrite(
    sql`select total as value from orders`,
    (total) => total > 0,
    (total) => sql`
      with changed as (update orders set total = ${total + amount})
      update items set price = ${total + amount}`,
  );

const RULES: Rule[] = [
  {
    rule: "two withdrawals are both counted",
    lock: sql`select from accounts for update`,
    commands: [withdraw(30), withdraw(50)],
    state: sql`select balance as value from accounts`,
    broken: { succeeded: 2, state: 50 },
    kept: { succeeded: 2, state: 20 },
  },
  {
    rule: "a balance does not go below zero",
    lock: sql`select from accounts for update`,
    commands: repeat(2, withdrawByDecrement(80)),
    state: sql`select balance as value from accounts`,
    broken: { succeeded: 2, state: -60 },
    kept: { succeeded: 1, state: 20 },
  },
  {
    rule: "ten buyers do not get more than three items",
    lock: sql`select from products for update`,
    commands: repeat(10, buy),
    state: sql`select stock as value from products`,
    broken: { succeeded: 10, state: -7 },
    kept: { succeeded: 3, state: 0 },
  },
  {
    rule: "an order is paid once",
    lock: sql`select from orders for update`,
    commands: repeat(2, pay),
    state: sql`select count(*)::int as value from payments`,
    broken: { succeeded: 2, state: 2 },
    kept: { succeeded: 1, state: 1 },
  },
  {
    rule: "a group has at most five members",
    lock: sql`select from accounts for update`,
    commands: repeat(2, joinGroup),
    state: sql`select count(*)::int as value from members`,
    broken: { succeeded: 2, state: 6 },
    kept: { succeeded: 1, state: 5 },
  },
  {
    rule: "one doctor stays on call when both leave",
    lock: sql`select from doctors for update`,
    commands: [leaveCall(1), leaveCall(2)],
    state: sql`select count(*)::int as value from doctors where on_call`,
    broken: { succeeded: 2, state: 0 },
    kept: { succeeded: 1, state: 1 },
  },
  {
    rule: "a deleted order is not edited",
    lock: sql`select from orders for update`,
    commands: [() => writeAtOnce(sql`delete from orders`), addToOrder(5)],
    state: sql`select count(*)::int as value from orders`,
    broken: { succeeded: 2, state: 0 },
    kept: { succeeded: 1, state: 0 },
  },
  {
    rule: "changes of an order and its items are all saved",
    lock: sql`select from orders for update`,
    commands: [addToOrder(1), addToOrder(5)],
    state: sql`select array[total, price] as value from orders, items`,
    broken: { succeeded: 2, state: [15, 15] },
    kept: { succeeded: 2, state: [16, 16] },
  },
];

describe("runConcurrently", () => {
  describe.each(RULES.map((rule) => [rule.rule, rule] as const))("%s", (_name, rule) => {
    it("is broken by commands without a lock", async () => {
      expect(
        await run(
          rule.commands.map((command) => command()),
          rule.state,
        ),
      ).toEqual(rule.broken);
    });

    it("is kept by commands with a lock", async () => {
      expect(
        await run(
          rule.commands.map((command) => command(rule.lock)),
          rule.state,
        ),
      ).toEqual(rule.kept);
    });
  });

  it("lets only the first of two atomic updates buy the last item", async () => {
    await db.execute(sql`update products set stock = 1`);

    const results = await runConcurrently(db, [buyAtOnce, buyAtOnce]);

    expect(results).toEqual([true, false]);
    expect(await read(sql`select stock as value from products`)).toBe(0);
  });

  it("throws the database error of a serializable transaction", async () => {
    const buySerializable = buy(undefined, "serializable");

    await expect(runConcurrently(db, [buySerializable, buySerializable])).rejects.toMatchObject({
      cause: { code: "40001" },
    });
    expect(await read(sql`select stock as value from products`)).toBe(2);
  });

  it("reveals a race inside one query", async () => {
    const join = writeAtOnce(
      sql`insert into members select 5 where (select count(*) from members) < 5`,
    );

    const outcome = await run([join, join], sql`select count(*)::int as value from members`);

    expect(outcome).toEqual({ succeeded: 2, state: 6 });
  });

  it("reveals a deadlock", async () => {
    const change = (first: SQL, second: SQL) => () =>
      db.transaction(async (tx) => {
        await tx.execute(first);
        await tx.execute(second);
      });
    const changeOrder = sql`update orders set total = 0`;
    const changeItem = sql`update items set price = 0`;

    await expect(
      runConcurrently(db, [change(changeOrder, changeItem), change(changeItem, changeOrder)]),
    ).rejects.toMatchObject({ cause: { code: "40P01" } });
  });

  it("finishes the other operations and throws the error of the failed one", async () => {
    const error = new Error("Broken operation");
    const fail = () => Promise.reject(error);

    await expect(runConcurrently(db, [fail, buyAtOnce])).rejects.toBe(error);
    expect(await read(sql`select stock as value from products`)).toBe(2);
  });

  it("throws when no operation writes", async () => {
    await expect(runConcurrently(db, [() => read(sql`select 1 as value`)])).rejects.toThrow(
      "No operation has written anything",
    );
  });

  it("types every result by its operation", async () => {
    const results = await runConcurrently(db, [
      buyAtOnce,
      () => Promise.resolve("text"),
      () => Promise.resolve(1),
    ]);

    expectTypeOf(results).toEqualTypeOf<[boolean, string, number]>();
  });
});
