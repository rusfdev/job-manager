# 004. Structure each module in layers

## Status

proposed

Date: 2026-11-30

## Context

[003](003-keep-module-entry-points-in-apps.md) leaves a module package
without transport code.

Domain logic has to be written and tested without infrastructure.

Every module has to share one structure and scale easily.

## Decision

A module is split into three layers: `domain`, `application` and
`infrastructure`.

- `domain` imports nothing from the other layers.
- `application` imports only `domain`.
- `infrastructure` imports `domain` and `application`.
- A linter checks these imports.

## Consequences

- Domain logic is tested without infrastructure.
- Every module has the same structure and scales easily.
- A feature that stores data touches several layers.
- A lint rule has to enforce the imports between layers.

## Alternatives

- A module without layers, with services working with the database
  directly. Rejected: domain logic cannot be tested without the database.
- Vertical slices: a folder per command or query with its own data access.
  Rejected: domain logic sits next to data access in every slice and cannot
  be tested without infrastructure.
