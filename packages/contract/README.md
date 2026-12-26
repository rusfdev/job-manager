# @job-manager/contract

The single definition of domain concepts used in more than one place, and the
description of the HTTP API.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- What nothing outside its module uses stays in the module. Move it here only
  when it is needed outside the module.
- Business rules stay in modules.
- Depends only on `@job-manager/lib`.
- A schema and its type share one name, without a `Schema` suffix:

  ```ts
  export const VacancyStatus = z.enum(["new", "applied"]);
  export type VacancyStatus = z.infer<typeof VacancyStatus>;
  ```

- Every object and array is `.readonly()`, also in an `Input`.
- Entities, responses and source settings also have `.brand("<Name>")`, and so do
  their nested objects that have a name of their own. An `Input` has no brand.
- A runtime enum is a `z.enum` of its values; code uses the string literals.
- Names are unique across the package.

## Structure

Folders are resources of the API, not modules, with two exceptions: `auth` holds
operations without a resource, `common` holds concepts that belong to no
resource.

```text
src/
├── index.ts                      the only entry point; exports the folders
├── contract.ts                   assembles contract
├── common/
│   ├── index.ts                  public files of the folder
│   └── <concept>.ts              one shared concept, for example password.ts
└── <resource>/
    ├── index.ts                  public files of the folder
    ├── <resource>.ts             all schemas of the resource; only zod
    └── <resource>-contract.ts    method, path, input, output and errors
```

- `common/` has one file per concept, with its constants. It never imports a
  resource folder.
- All schemas of a resource, with their constants, live in `<resource>.ts`. A part
  of it gets its own file only to avoid an import cycle or when it has logic of
  its own with a spec, for example `vacancy-url.ts`. `<resource>-contract.ts` stays
  apart, so that importing a schema does not load oRPC.
- A spec covers only logic of our own, for example the normalization in
  `vacancy-url.ts`, never what zod does.
- A source lives in `source/sources/<source>.ts`: its settings with their limits
  and its `defineSource`. `SOURCES` in `source.ts` is the list of them; a union of
  sources is built from it with `sourcesToUnion`. `source-definition.ts` and
  `keyword.ts` are apart because the sources import them and `source.ts` imports
  the sources.
- `@orpc/*` is imported only in `common/route.ts`.
- Files are never split for the sake of exports. The `index.ts` of a
  folder decides what is public; the root one only exports the folders.
- In the `index.ts` of a folder, `export *` a file that is public as a whole, list
  the names of a file that also has internal ones, for example `pagination.ts`,
  and leave out an internal file, for example `*-contract.ts`.
- Inside the package import the file, never `index.ts`.

## REST API

The HTTP API is strictly REST. oRPC only describes it.

| Contract key | Method and path                   | Success         |
| ------------ | --------------------------------- | --------------- |
| `list`       | `GET /<resources>`                | 200, list       |
| `get`        | `GET /<resources>/{id}`           | 200, entity     |
| `create`     | `POST /<resources>`               | 201, entity     |
| `update`     | `PATCH /<resources>/{id}`         | 200, entity     |
| `delete`     | `DELETE /<resources>/{id}`        | 204, no body    |
| `<action>`   | `POST /<resources>/{id}/<action>` | 200, 202 or 204 |

- A URL names a resource: plural, kebab-case. CRUD paths contain no verbs.
- An action exists only when it is not a create, read, update or delete.
- Every procedure starts with `route({ method, path })` from `common/route.ts`,
  never with `oc`. An empty response has no `.output`.
- An operation has one flat input schema, `CreateFeedInput`, even when it repeats
  another. It says what the operation takes, not where HTTP carries it: oRPC
  takes the fields named in the path from the URL and the rest from the query of
  a `GET` or the body of any other method.
- An input describes what a client sends, so HTTP, forms and tools share it.
  Commands and queries of modules never use it.

- All fields of a list input are `.optional()`, and so is the input itself in the
  contract: `.input(GetFeedListInput.optional())`. A schema never fills in a
  default: it is a constant next to the schema, for example
  `DEFAULT_PAGINATION_LIMIT`, and the module applies it.
- Numbers and booleans are plain `z.number()` and `z.boolean()`, also in the input
  of a `GET`: the API converts strings to the type of the schema.
- Only business errors are declared in `.errors()`, under the `code` of the
  error class. Their status is always 400; clients tell them apart by code.
  Generic errors (`BAD_REQUEST`, `UNAUTHORIZED`, `NOT_FOUND`,
  `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`) are never declared.
- A paginated list is `{ items, nextCursor }`, ordered by id,
  newest first. The cursor is the id of the last item: a client sends
  `nextCursor` back as it is, and a malformed one is a `BAD_REQUEST`. Lists are
  filtered, never sorted by request.
- The list schema is `definePage(Feed, FeedId).brand("FeedList")`: the item and the
  cursor; `definePage` makes it readonly. Its
  input is `definePageInput(FeedId)`, extended with the filters and then made
  readonly: a readonly schema has no `.extend()`. The type
  `Page<Item, Cursor>` is inferred from `definePage`: change the schema only.

## Naming

| What                          | Pattern                       | Example                  |
| ----------------------------- | ----------------------------- | ------------------------ |
| Entity                        | `<Resource>`                  | `Feed`                   |
| Field                         | `<Resource><Field>`           | `FeedId`, `FeedInterval` |
| List response                 | `<Resource>List`              | `FeedList`               |
| Input                         | `<Action><Resource>Input`     | `CreateFeedInput`        |
| Input of a list               | `Get<Resource>ListInput`      | `GetFeedListInput`       |
| Input without a resource      | `<Action>Input`               | `SignInInput`            |
| Other response                | by its content, no suffix     | `AuthToken`              |
| Registry                      | plural                        | `SOURCES`                |
| Constant                      | kind of the value first       | `MIN_PASSWORD_LENGTH`    |
| Limit of source settings      | `<SOURCE>_<LIMIT>`            | `DJINNI_MAX_KEYWORDS`    |
| Business error code           | the `code` of the error class | `EMAIL_ALREADY_EXISTS`   |
| Schema factory                | `define<What>`                | `definePage`             |
| API description of a resource | `<resource>`                  | `feed`                   |
| Whole API                     | `contract`                    | `contract.feed.list`     |

A schema exists only if it has fields: no empty `Input`.
