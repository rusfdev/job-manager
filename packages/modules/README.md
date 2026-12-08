# Modules

A module is one bounded context of the application, for example jobs or
users. It is a package that holds all code of its context, including the entry
points for apps. An app connects a module only through the module's entry
module for that app.

## Layers

- `src/domain` — business rules of the context. Imports nothing from the
  other layers.
- `src/application` — use cases of the context. Imports `domain`.
- `src/infrastructure` — implementations that talk to the outside world: the
  database, external services. Imports `domain` and `application`.
- `src/presentation/<entry point>` — adapters of one entry point, for example
  `presentation/http`. Imports all other layers.
- `src/<name>.module.ts` — the core NestJS module that connects the layers
  except `presentation`.
- `src/<name>-<entry point>.module.ts` — the entry module of one app, for
  example `jobs-http.module.ts`, exported as a package subpath. Details:
  [ADR 003](../../docs/adr/003-keep-entry-points-in-module-packages.md).

## Lint

The `module` lint config from `@job-manager/oxlint-config` checks what each
layer and the root module files may import. The import rules are only in
`ELEMENTS` and `FILES` in
[packages/oxlint-config/src/module.ts](../oxlint-config/src/module.ts).
