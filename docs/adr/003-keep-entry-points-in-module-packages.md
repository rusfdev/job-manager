# 003. Keep entry points in module packages

## Status

accepted

Date: 2026-12-07

## Context

A module is a package. Several apps use the same module. Each app needs its
own entry point: HTTP, MCP or jobs.

Each entry point needs its own libraries. An app does not need the libraries
of other entry points.

pnpm installs required peer dependencies automatically, but not optional ones.

## Decision

Each app has its own entry point in the module package. An entry point is a
folder with its own NestJS module, exported as a package subpath, for example
`./api`.

The package lists the libraries of its entry points as optional peer
dependencies. The app adds them to its own dependencies.

## Consequences

- All code of a bounded context stays in one package.
- An app loads only its entry point and installs only its libraries.
- If an app does not add a library, its entry point fails to load.
- Module packages mark these libraries as optional in `peerDependenciesMeta`.
- Next decision: where an entry point that calls several modules lives.

## Alternatives

- Entry points in apps. Rejected: the code of one context spreads across
  apps.
- One package per entry point. Rejected: each one needs its own
  `package.json`, `tsconfig` and build.
