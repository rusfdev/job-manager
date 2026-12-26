---
name: writing-tests
description: Rules for backend tests in this repository. Use before writing a new test or changing what an existing test sets up or checks.
---

# Writing tests

## Order of work

1. Read the tests next to the code. Use the helpers in `__tests__/` and
   `@job-manager/testing`, do not write copies.
2. Name the bug that every planned test catches. Drop the test if you cannot, or
   if another test catches the same bug. Coverage is not a reason.
3. Show the user the list of tests. Write them after the user agrees.
4. Write the tests by the rules below.
5. Run the new tests three times: tests that disturb each other fail only
   sometimes. Run `pnpm check-types`: Vitest does not check types.
6. Report what is tested, what is not and why. Report bugs: do not write a test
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
- When the code refuses, check the error and that the row is equal to the row
  created before the action.
- Make only one thing wrong in a test of a refusal, otherwise it can pass because
  of another one. To test access to the feed of another user, create that feed: a
  missing feed gives the same `FeedNotFoundError`.
- If the code has a constant, use it in the setup and in the check: the test
  proves that a list is cut at the limit, not that the limit is 10. Write a
  number only when the test promises exactly this number.

### A `Result` is checked in two steps

First `assert` narrows the type, then the test checks the error or the value. Do
not build a second `Result` with `ok()` or `err()` to compare with.

```ts
// Bad
expect(result).toEqual(err(new UserNotFoundError(userId)));

// Good
assert(!result.isOk);
expect(result.error).toBeInstanceOf(UserNotFoundError);
```

### The expected object has a type

`toEqual` accepts any object. With a type, `pnpm check-types` finds a missing,
extra or renamed field. Use `satisfies` or a declared type, never `as`.

```ts
// Bad
expect(savedFeed).toEqual({ id: feed.id, active: false /* other fields */ });

// Good
expect(savedFeed).toEqual({ id: feed.id, active: false /* other fields */ } satisfies SelectFeed);
```

### A value is written once

A value that must come out the same as it went in is a constant at the beginning
of the test, used in the setup and in the check. Two copies can differ by mistake.

```ts
// Bad
const { id } = await seedVacancy(db, {
  ownerId,
  createdAt: new Date("2026-01-02T03:04:05.678Z"),
});
expect(result.value).toEqual({
  createdAt: IsoDateTime.parse("2026-01-02T03:04:05.678Z"),
  // other fields
});

// Good
const createdAt = IsoDateTime.decode("2026-01-02T03:04:05.678Z");
const { id } = await seedVacancy(db, { ownerId, createdAt: new Date(createdAt) });
expect(result.value).toEqual({
  createdAt,
  // other fields
});
```

Two exceptions:

**The code must change the value.** Write the input and the result separately, and
the result by hand. With one clean description on both sides the test passes even
when the code cleans nothing. A repeated formula repeats its mistake.

```ts
// Good
const description = VacancyDescription.parse('<p class="lead">Remote team</p>');
const sanitizedDescription = VacancyDescription.parse("<p>Remote team</p>");

// Bad
nextCollectionAt: new Date(lastCollectedAt.getTime() + minutesToMs(interval)),

// Good: collected at 10:00 with an interval of 15 minutes.
nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
```

**The test is not about the field.** Take it from the created record. This test is
about the status; `...vacancy` checks that the rest did not change.

```ts
const { from, to } = VACANCY_TRANSITION_RULES.apply;
const vacancy = await seedVacancy(db, { ownerId, status: from[0], version: Version.decode(1) });
await handler.execute({ ownerId, vacancyId: vacancy.id, transition: "apply" });
expect(await findSaved(vacancy.id)).toEqual({
  ...vacancy,
  status: to,
  version: Version.decode(2),
  updatedAt: expect.any(Date),
} satisfies SelectVacancy);
```

## Test data

- Values that the code can mix up are different: the old and the new value, the
  owner and another user. Otherwise the test passes even when nothing is saved.
- Ids are valid, also for a missing record: use `generateId()`. The database
  rejects a malformed id before our code answers.
- Dates are explicit. A test does not depend on the order of inserts.

### Everything important for the test is visible inside the test

Leave to the helper only the fields that the test is not about. When the test
checks that nothing changed, show the fields that the action tries to change.

```ts
// Bad: was `active` true before the command? The settings are in another place.
const feed = await seedFeed(db, { ownerId, settings: KOTLIN_SETTINGS });
await handler.execute({ ownerId, feedId: feed.id, active: false });

// Good
const feed = await seedFeed(db, {
  ownerId,
  settings: DjinniSettings.decode({ keywords: ["old"] }),
  active: true,
});
await handler.execute({ ownerId, feedId: feed.id, active: false });
```

### A record is not created inside another call

Create it on its own line and give it a name that says whose or what it is.

```ts
// Bad
const { id } = await seedFeed(db, { ownerId: await seedUser(db) });

// Good
const anotherOwnerId = await seedUser(db);
const { id } = await seedFeed(db, { ownerId: anotherOwnerId });
```

### `setup()` creates only what every test needs

Every test calls `setup()`. It creates the dependencies and the object under
test. A test that needs a feed creates it itself: in the test "returns an error
for a missing feed" a feed from `setup()` confuses the reader. A test of a pure
function without dependencies needs no `setup()`.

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
- No `if` and no `try/catch`: a branch that does not run skips the check. Use
  `assert(result.isOk)` for a returned result and `await expect(promise).rejects`
  for a thrown error.
- The name states the result and the condition: "returns FeedNotFoundError for a
  missing feed", not "works correctly".

### One `describe` for one class or function

A file with a command contains one class, so its tests are in one `describe`, not
split into "success" and "errors". If the code file exports several functions,
each has its own `describe`, and several in one file are correct.

```ts
// Bad: one class, two groups.
describe("UpdateFeedHandler", () => {});
describe("UpdateFeedHandler errors", () => {});

// Good: result.ts exports several functions.
describe("ok", () => {});
describe("unwrap", () => {});
```

## Stability

- A test passes alone and in any order, and does not use the data of another test.
- Every file that works with the database has its own one, clean before every
  test. Tests never use the development database.
- Never sleep. Wait for an event or a condition.
- Fix the cause of an unstable test. Do not add a retry or a longer timeout.
- A skipped test states the reason: `context.skip("reason")`.
