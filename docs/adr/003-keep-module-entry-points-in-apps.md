# 003. Keep module entry points in apps

## Status

proposed

Date: 2026-11-30

## Context

[002](002-package-each-module-as-a-workspace-package.md) makes each module a
package that exports only what apps use.

An entry point is bound to a transport: HTTP, MCP or background jobs. A
transport's libraries are needed only by the app that serves it.

An app decides which endpoints, jobs and tools it opens, and one entry point
can call several modules.

## Decision

Module entry points live in apps: controllers, workers and MCP tools.

- A module package holds no transport code.
- An entry point calls a module through `CommandBus` and `QueryBus`.

## Consequences

- A module package does not depend on transport libraries and runs unchanged
  in any app.
- Transport libraries are declared only in the app that uses them.
- A module exports its commands and queries for apps.
- The entry points of one module are spread across the apps that use it.
- Controllers inside module packages move to the apps.

## Alternatives

- Entry points as subpaths of the module package (`/api`, `/worker`,
  `/mcp`). Rejected: the package depends on every transport its entry points
  use.
- A package per entry point of each module. Rejected: an entry point that
  calls several modules belongs to no single module, and the app does not
  decide which entry points it opens.
