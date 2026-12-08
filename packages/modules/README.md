# Modules

A module is one bounded context of the application, for example jobs or
users. It is a package that holds all code of its context, including the entry
points for apps. An app connects a module only through the module's entry
module for that app.

## Layers

- `src/domain` — business rules of the context.
- `src/application` — actions that change data, only through aggregates
  (`commands`), and ports to the outside world (`ports`).
- `src/application/queries` — actions that read data directly from the
  database with Drizzle.
- `src/infrastructure` — implementations of ports: the database, external
  services.
- `src/presentation/<entry point>` — controllers and other adapters of one
  entry point, for example `presentation/http`.
- `src/<name>.module.ts` — the core NestJS module that connects `domain`,
  `application` and `infrastructure`.
- `src/<name>-<entry point>.module.ts` — the entry module of one app, for
  example `jobs-http.module.ts`, exported as a package subpath. Details:
  [ADR 003](../../docs/adr/003-keep-entry-points-in-module-packages.md).

## Legacy layout

`auth` and `user` still use the previous folders (`commands`, `queries`,
`persistence`, `api`) and the `legacyModule` lint config. They move to the
layers above in separate tasks.

## Lint

The `module` lint config from `@job-manager/oxlint-config` checks what each
layer and the root module files may import. The import rules are only in
`ELEMENTS` and `FILES` in
[packages/oxlint-config/src/module.ts](../oxlint-config/src/module.ts).
