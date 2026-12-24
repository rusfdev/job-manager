# Modules

A module is one bounded context of the application, for example vacancy or
user. It is a package that holds all code of its context, including the entry
points for apps. An app connects a module only through the entry point for
that app.

## Structure

```text
src/
├── index.ts          entry point "." for other modules
├── core/
│   ├── index.ts      <Name>CoreModule and what api and worker use
│   ├── commands/     create-feed.ts: CreateFeedCommand, CreateFeedHandler
│   ├── queries/      get-feed-list.ts
│   ├── domain/       aggregates, value objects and errors/ of their rules
│   ├── mappers/      feed-mapper.ts: toFeedResponse, toFeedAggregate, toFeedRow
│   ├── errors/       errors of commands and queries
│   └── repositories/ feed-repository.ts
├── api/              entry point "./api": <Name>ApiModule, controllers
└── worker/           entry point "./worker": <Name>WorkerModule, processors
```

- A folder exists only if it has files. A module may add its own folders to
  `core/`, for example `sources/` in feed or `providers/` in auth.
- `api/index.ts` and `worker/index.ts` export only their Nest module.
- Entry point `.` exists only when another module uses the package. It exports
  the core module and only the handlers other modules call, with their command
  and result types.
- File names are kebab-case and follow the class, with hyphens only:
  `FeedRepository` is in `feed-repository.ts`. A test lies next to its file.
- Classes are injected directly: no interfaces or tokens for repositories.
- A command or a query declares its own fields with the types of domain concepts,
  for example `FeedId`. `core/` never uses an `Input` of the contract: a
  controller turns it into a command.
- Every conversion between a database row, an aggregate and a response is a pure
  function in `mappers/<resource>-mapper.ts`, named after its result:
  `toFeedResponse(row)`, `toFeedAggregate(row)`, `toFeedRow(feed)`. A module
  without aggregates has only the first one. `domain/` never imports a mapper.
- A list query selects `limit + 1` rows: the extra one tells `toPage` that there
  is a next page. Without it the list silently ends at the first page, so every
  list has an e2e test with more items than the limit.
- The query decides what the cursor is and passes it to `toPage` as a getter:
  `(feed) => feed.id`.

## API

A controller mirrors the contract: one `<Resource>Controller` per resource, one
method per contract key with the same name. `contract.feed.get` is
`FeedController.get()`. A method maps the errors of a failed `Result` by hand
with a `switch` that ends in `assertNever`, so a new error without a case
does not compile.

## Lint

The `module` lint config from `@job-manager/oxlint-config` checks what each
folder may import: `api` and `worker` see `core` only through
`core/index.ts`. The rules are in `ELEMENTS` and `FILES` in
[packages/oxlint-config/src/module.ts](../oxlint-config/src/module.ts).
