# 002. Package each module as a workspace package

## Status

accepted

Date: 2026-11-30

## Context

[001](001-build-a-modular-monolith.md) makes each bounded context a module.

Several apps need the same modules, and one app never imports another.

Module boundaries have to hold without relying on convention.

## Decision

A module is a workspace package `packages/modules/<context>`.

- The package's `exports` lists only what apps use; everything else is
  closed.

## Consequences

- An app uses a module by depending on its package.
- Module internals are closed by `exports`, not by review.
- Every module costs a package: `package.json`, `tsconfig`, a build step and
  an entry in `sortImports` in `.oxfmtrc.json`.
- Follow-on decision: where entry points live.

## Alternatives

- Modules as folders inside one app. Rejected: boundaries hold only by
  convention, and a second app cannot reuse a module without importing one
  app from another.
