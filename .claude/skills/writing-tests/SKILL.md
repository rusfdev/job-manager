---
name: writing-tests
description: Rules for backend tests in this repository. Use before writing a new test or changing what an existing test sets up or checks.
---

# Writing tests

## Order of work

1. Read the tests next to the code. Use the helpers in `__tests__/` and
   `@job-manager/testing`, do not write copies. Take only the helpers, not the
   structure: when the tests differ from this skill, the skill wins.
2. Name the bug that every planned test catches. Drop the test if you cannot.
   Coverage is not a reason.
3. Show the user the list of tests. Write them after the user agrees.
4. Write the tests by the rules below.
5. Run the new tests three times: tests that disturb each other fail only
   sometimes. Run `pnpm check-types`: Vitest does not check types.
6. When the user corrects a test, name the reason for the correction and check
   every test in the file against it. Do not copy the form where the reason does
   not apply.
7. Report what is tested, what is not and why. Report bugs: do not write a test
   that accepts a bug as correct. Report old tests that catch nothing: the user
   decides whether to delete them.

## What to test

- New behaviour comes with a test. A bug fix starts with a test that fails on
  the old code.
- Use the cheapest level: the variants of a rule on the pure function, and one
  test with the database that proves the rule is used.
- Test failures too: not found, forbidden, conflict, a repeated action, two
  actions at the same time.
- A record of another user cannot be read, changed or deleted.
- Take one ordinary value and the boundaries: a feed due exactly now and a feed
  due a millisecond later.
- Put cases that differ only in data into `test.each`.
- Omitted fields of a partial update need one test, not one per field: send one
  field and compare the rest. Add another only for a field with its own branch.
- Do not combine all conditions: after the first refusal the next checks do not
  run.
- Do not test libraries, types, values of constants, getters, simple schemas and
  cases that cannot happen.

## What to check

- Check what a caller sees: the returned value, the row in the database, the
  content of a message sent outside. A call of our own function is not a result.
- Compare whole objects and lists with `toEqual`: a check of one field or item
  misses a wrong field or an extra row. No snapshots: they hide the expected
  value.
- **Every test of a command and of a query checks the number of rows**, also when
  the command refuses and when the query only reads:
  `expect(await db.$count(vacancies)).toBe(3)`. It costs one line. Checks of
  single rows do not notice an extra or a lost one.
- The expected object has a type: declare it (`const expected: SelectVacancy`) or
  use `satisfies` inside `toEqual`. Never use `as`.
- Use a `Set` only for several rows in an unknown order, never for one row.
- If a rule has its own function and its own test, call that function for the
  expected value: the test of a handler must survive a change of the rule. Choose
  an input that the function changes, otherwise the test passes without it.
- If the code under test calculates the value itself, write the result by hand: a
  repeated formula repeats its mistake. Collected at 10:00 with an interval of 15
  minutes: `nextCollectionAt: new Date("2026-01-01T10:15:00Z")`.
- When the code refuses, check the error and that the row is equal to the row
  created before the action.
- Make only one thing wrong in a test of a refusal, otherwise it can pass because
  of another one. To test access to the feed of another user, create that feed: a
  missing feed gives the same `FeedNotFoundError`.
- If the code has a constant, use it in the setup and in the check: the test
  proves that a list is cut at the limit, not that the limit is 10. Write a
  number only when the test promises exactly this number.

## Example

The numbers in both tests match.

```ts
// Bad

// 2. The name does not state the result.
it("works correctly", async () => {
  // 1. The dependencies are created inside the test: every test repeats them.
  const owner = await seedUser(db);
  const ownerId = owner.id;
  const handler = new UpdateVacancyHandler(db);
  // 3. A wall of constants: the reader does not see what the test does.
  const createdAt = IsoDateTime.decode("2026-01-02T03:04:05.678Z");
  const oldFields = {
    position: VacancyPosition.decode("Old position"),
    description: VacancyDescription.decode("<p>Old description</p>"),
    status: "applied",
    createdAt: new Date(createdAt),
  } satisfies Partial<SelectVacancy>;
  const position = VacancyPosition.decode("New position");
  const description = VacancyDescription.decode('<p class="lead">Remote team</p>');
  // 7. Repeats the sanitizing rules: fails when they change, though the handler is correct.
  const sanitizedDescription = VacancyDescription.decode("<p>Remote team</p>");
  const anotherVacancy = await seedVacancy(db, { ownerId, ...oldFields });
  const vacancy = await seedVacancy(db, { ownerId, ...oldFields });

  const result = await handler.execute({ ownerId, vacancyId: vacancy.id, position, description });

  // 4. A second `Result` is built only to compare with.
  // 5. `as` hides a missing field from `check-types`.
  // 6. The expected vacancy is described twice: here and below.
  expect(result).toEqual(
    ok({
      id: vacancy.id,
      url: vacancy.url,
      position,
      description: sanitizedDescription,
      status: oldFields.status,
      createdAt,
      // 10. Any time passes, also the old one.
      updatedAt: expect.any(String),
    } as Vacancy),
  );
  // 8. Several checks in one: a failure does not say which vacancy is wrong.
  // 9. The number of rows is not checked explicitly: it is hidden in the comparison of sets.
  expect(new Set(await db.select().from(vacancies))).toEqual(
    new Set([
      anotherVacancy,
      { ...vacancy, position, description: sanitizedDescription, updatedAt: expect.any(Date) },
    ]),
  );
});
```

```ts
// Good

const NOW = new Date("2026-01-01T12:00:00Z");

afterEach(() => {
  vi.useRealTimers();
});

// 1. The preparation is above the tests: users, the handler and a query.
// `findVacancy` only reads, the test checks.
async function setup() {
  const [actor, stranger] = await Promise.all([seedUser(db), seedUser(db)]);
  const handler = new UpdateVacancyHandler(db);
  const findVacancy = async (id: VacancyId) => {
    const [row] = await db.select().from(vacancies).where(eq(vacancies.id, id));
    return row;
  };
  return { actor, stranger, handler, findVacancy };
}

// 2. The result is clear from the name.
it("updates only the given vacancy and returns it", async () => {
  const { actor, stranger, handler, findVacancy } = await setup();
  vi.setSystemTime(NOW);
  const secondVacancy = await seedVacancy(db, { ownerId: actor.id });
  const vacancy = await seedVacancy(db, { ownerId: actor.id });
  const strangerVacancy = await seedVacancy(db, { ownerId: stranger.id });

  // 3. The new values are only here. The check refers to `cmd`.
  const cmd = {
    ownerId: actor.id,
    vacancyId: vacancy.id,
    position: VacancyPosition.decode("New position"),
    description: VacancyDescription.decode('<p class="lead">text<script>alert(1)</script></p>'),
  } satisfies UpdateVacancyCommand;

  // 5. The type is declared: `check-types` finds a missing field.
  // For an object written inside `toEqual`, use `satisfies SelectVacancy`.
  // 6. One expected vacancy for the database and for the answer.
  const expectedVacancy: SelectVacancy = {
    ...vacancy,
    // 10. The exact time: the test fails when `updatedAt` is not updated.
    updatedAt: NOW,
    position: cmd.position,
    // 7. Proves that the rule is used, not what the rule is.
    description: unwrap(sanitizeDescription(cmd.description)),
  };

  const result = await handler.execute(cmd);
  // 4. First the type, then the value.
  assert(result.isOk);

  // 8. One line for each vacancy: the changed one and the two that must stay the same.
  expect(await findVacancy(vacancy.id)).toEqual(expectedVacancy);
  expect(await findVacancy(secondVacancy.id)).toEqual(secondVacancy);
  expect(await findVacancy(strangerVacancy.id)).toEqual(strangerVacancy);

  // 9. NOTHING EXTRA: three vacancies were created, exactly three are in the database.
  expect(await db.$count(vacancies)).toBe(3);

  // 6. The answer is the same expected vacancy.
  expect(result.value).toEqual(toVacancy(expectedVacancy));
});
```

## Test data

- Values that the code can mix up are different: the old and the new value, the
  owner and another user. Otherwise the test passes even when nothing is saved.
- Ids are valid, also for a missing record: use `generateId()`. The database
  rejects a malformed id before our code answers.
- Dates are explicit. A test does not depend on the order of inserts.
- The record under test is not created first: a query that forgot `id` usually
  returns the first one, and the test passes.
- Leave to the helper only the fields that the test is not about. When the test
  checks that nothing changed, show the fields that the action tries to change.
- Create every record on its own line, not inside another call, and give it a name
  that says whose or what it is: `strangerVacancy`.
- Declare a constant only when the check refers to it. The values of a command stay
  in `cmd`. If nothing refers to the command, pass it directly to `execute()`.

### `setup()`

Every test calls `setup()`. It creates users, the dependencies, the object under
test and the queries used by several tests: `findVacancy(id)`. The queries only
read: `assert` and `expect` stay in the test. A test creates its own vacancies and
feeds: in the test "returns an error for a missing feed" a feed from `setup()`
confuses the reader. A test of a pure function without dependencies needs no
`setup()`.

## What is real and what is replaced

- Our own code and the database are real: a mock repeats our assumptions, and the
  test passes even when the real code behaves differently.
- Replace only what is outside: other services, the network, queues, time and
  randomness.
- A replacement behaves like the real thing, including its refusals, and has its
  types: `vi.fn<CollectFeedQueue["add"]>()`, not `vi.fn()`.
- Production code has nothing that exists only for tests.

## Form

- One test checks one behaviour. Setup, action and check are separated by blank
  lines.
- Build the expected object before the action. Build it after the action only when
  it needs a value that the action creates, for example an id.
- No `if` and no `try/catch`: a branch that does not run skips the check. Use
  `assert(result.isOk)` or `assert(!result.isOk)` for a returned result and
  `await expect(promise).rejects` for a thrown error.
- The name states the result and the condition: "returns FeedNotFoundError for a
  missing feed", not "works correctly".
- One `describe` for one class or function, not split into "success" and "errors".
  If the code file exports several functions, each has its own `describe`.

## Stability

- A test passes alone and in any order, and does not use the data of another test.
- Every file that works with the database has its own one, clean before every
  test. Tests never use the development database.
- Never sleep. Wait for an event or a condition.
- Fix the cause of an unstable test. Do not add a retry or a longer timeout.
- A skipped test states the reason: `context.skip("reason")`.
