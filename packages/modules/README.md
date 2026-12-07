# Modules

A module is one bounded context of the application, for example vacancies or
users. It is a package that holds all code of its context, including the entry
points for apps. An app connects a module only through the module's entry
point for that app.

## Folders

- `src/domain` — business rules of the context.
- `src/commands` — actions that change data, only through aggregates.
- `src/queries` — actions that read data directly from the database with
  Drizzle.
- `src/persistence` — code that saves data to the database and loads it
  back.
- `src/<name>.module.ts` — the NestJS module that connects the folders above.
- `src/api` — the entry point for the `api` app. Details:
  [ADR 003](../../docs/adr/003-keep-entry-points-in-module-packages.md).

## Lint

The `module` lint config from `@job-manager/oxlint-config` checks what each
folder and the module file may import. The import rules are only in
`ELEMENTS` and `FILES` in
[packages/oxlint-config/src/module.ts](../oxlint-config/src/module.ts).
