---
name: writing-tests
description: Rules for backend tests in this repository. Use before writing a new test or changing what an existing test sets up or checks.
---

# Writing tests

## Order of work

1. Read the tests next to the code and the helpers in `__tests__/` and
   `@job-manager/testing`. Use these helpers, do not write copies.
2. Answer two questions for every test you plan.
   - Which bug does it catch? If you cannot name it, do not write the test.
     Coverage is not a reason.
   - Does another test already catch it? Then do not write a second one.
3. Show the user the list of tests. Write them after the user agrees.
4. Write the tests by the rules below.
5. Check every test you wrote or changed:
   - It checks a result.
   - Everything it checks is visible inside the test.
   - It fails when the code is broken. Remove the checks in the code one at a
     time, see that the right test fails for the right reason, restore the code.
6. Run the new tests three times: tests that disturb each other fail only
   sometimes. Then run `pnpm check-types`: Vitest does not check types.
7. Report what is tested, what is not and why. Report bugs you found: do not
   write a test that accepts a bug as correct. Report old tests that catch
   nothing: the user decides whether to delete them.

## What to test

- New behaviour comes with a test. A bug fix starts with a test that fails on
  the old code.
- Use the cheapest level that shows the behaviour. Test the variants of a rule on
  the pure function, and add one test with the database that proves the rule is used.
- Failures matter as much as success: not found, forbidden, conflict, a repeated
  action, two actions at the same time.
- A record of another user cannot be read, changed or deleted.
- Take one ordinary value and the boundaries. For "collect the feeds that are
  due" these are a feed due exactly now and a feed due a millisecond later.
- Put cases that differ only in data into `test.each`.
- Do not combine all conditions. If the first check refuses, the next ones do not
  run, so their combinations test nothing new.
- Do not test libraries, types, values of constants, getters, simple schemas and
  cases that cannot happen.

## What to check

- Check what a caller sees: the returned value, the row in the database, the
  message sent outside. A call of our own function is not a result. For a
  message, check its content, not only that it was sent.
- Compare whole objects and lists with `toEqual`: a check of one field or one
  item misses a wrong field or an extra row. Do not use snapshots: they hide the
  expected value.
- When the code refuses, check the error and that nothing changed: the row is
  equal to the row created before the action.
- Make only one thing wrong in a test of a refusal, otherwise it can pass because
  of another one. To test access to the feed of another user, create that feed:
  a missing feed gives the same `FeedNotFoundError`.
- If the code has a constant, use it in the setup and in the check: the test
  proves that a list is cut at the limit, not that the limit is 10. Write a
  number only when the test promises exactly this number.

### The expected object has a type

`toEqual` accepts any object. When a field of the feed is renamed, an object
without a type stays as it was, and you learn about it only when the test runs.
With a type, `pnpm check-types` points to the outdated test at once. Do not
silence it with `as`.

Only the fields that the database fills have no value in the test: write
`createdAt: feed.createdAt`, and `updatedAt: expect.any(Date)` after an update.

```ts
// Bad: nothing connects this object with the feed type.
expect(savedFeed).toEqual({ id: feed.id, active: false /* other fields */ });

// Good: a missing, extra or renamed field is a type error.
expect(savedFeed).toEqual({ id: feed.id, active: false /* other fields */ } satisfies SelectFeed);

// Good: the same with a declared type.
const expected: SelectFeed = { id: feed.id, active: false /* other fields */ };
expect(savedFeed).toEqual(expected);
```

### A calculated result is written by hand

The feed was collected at 10:00 with an interval of 15 minutes, so the next
collection is at 10:15. If the test repeats the formula of the code, a mistake in
the formula is in both places and the test passes.

```ts
// Bad: the same calculation as in the code.
nextCollectionAt: new Date(lastCollectedAt.getTime() + minutesToMs(interval)),

// Good: the answer is known in advance.
nextCollectionAt: new Date("2026-01-01T10:15:00Z"),
```

## Test data

- Values that the code can mix up are different: the old and the new value, the
  owner and another user. If the old value is equal to the new one, the test
  passes even when nothing is saved.
- Ids are valid, also in a test of a missing record: use `generateId()`. The
  database rejects a malformed id before our code answers.
- Dates are explicit. If the order of rows matters, set their dates or ids:
  the order of inserts does not guarantee it.

### Everything the test checks is visible inside the test

This test turns `active` off and then checks the saved feed. The reader must see
the feed as it was before: otherwise it is unclear whether the command changed
`active` or it was `false` from the start. Leave to the helper only the fields
that the test does not check and the fields that the database fills. When the test checks that nothing changed, the
fields that the action tries to change must be visible.

```ts
// Bad: `active` is set somewhere inside seedFeed, the settings are in a constant.
// To understand the test, you have to open two other places.
const feed = await seedFeed(db, { ownerId, settings: KOTLIN_SETTINGS });
await handler.execute({ ownerId, feedId: feed.id, active: false });

// Good: the test shows that `active` was true and what the settings were.
const feed = await seedFeed(db, {
  ownerId,
  settings: DjinniSettings.decode({ keywords: ["old"] }),
  active: true,
  // and the other fields that the test checks
});
await handler.execute({ ownerId, feedId: feed.id, active: false });
```

### `setup()` creates only what every test needs

Every test calls `setup()`. It creates the dependencies and the object under
test. If it also creates a feed, the test "returns an error for a missing feed"
gets one too, and the reader wonders why it is there. A test of a pure function
without dependencies needs no `setup()`.

```ts
// Bad: not every test needs a feed.
async function setup() {
  const ownerId = await seedUser(db);
  const feed = await seedFeed(db, { ownerId });
  const feedRepository = new FeedRepository(db);
  const handler = new UpdateFeedHandler(feedRepository);
  return { ownerId, feed, handler };
}

// Good: a test that needs a feed creates it itself.
async function setup() {
  const ownerId = await seedUser(db);
  const feedRepository = new FeedRepository(db);
  const handler = new UpdateFeedHandler(feedRepository);
  return { ownerId, handler };
}
```

## What is real and what is replaced

- Our own code and the database are real. A mock repeats what we assume about
  the code, so the test passes even when the real code behaves differently.
- Replace only what is outside: other services, the network, queues, time and
  randomness.
- A replacement behaves like the real thing, including its refusals, and has its
  types: `vi.fn<CollectFeedQueue["add"]>()`, not `vi.fn()`.
- Production code has nothing that exists only for tests.

## Form

- One test checks one behaviour. Setup, action and check are separated by blank
  lines.
- No `if` and no `try/catch`: a branch that does not run makes the test pass
  without a check. Use `assert(result.isOk)` for a returned result and
  `await expect(promise).rejects` for a thrown error.
- The name states the result and the condition: "returns FeedNotFoundError for a
  missing feed", not "works correctly".

## Stability

- A test passes alone and in any order. It does not use the data of another test.
- Every file that works with the database has its own one, clean before every
  test. Tests never use the development database.
- Never sleep. Wait for an event or a condition.
- Fix the cause of an unstable test. Do not add a retry or a longer timeout.
- A skipped test states the reason: `context.skip("reason")`.
