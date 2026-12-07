# 001. Build a modular monolith

## Status

accepted

Date: 2026-11-30

## Context

The backend covers several bounded contexts.

Several apps need the same modules.

The backend is built on NestJS. A NestJS module has its own DI scope and
explicit `exports`, so a bounded context maps onto a NestJS module without
workarounds.

## Decision

The backend is a modular monolith.

- One bounded context is one module with its own NestJS module.
- Modules are not deployed as separate services: each app runs the modules
  it uses in its own process.

## Consequences

- The code of one bounded context lives in one module.
- Modules inside one app make no network calls to each other.
- Modules inside one app share its process: a heavy module slows down the
  others in that app.
- Follow-on decisions: the physical form of a module; where entry points
  live; the inner structure of a module; how modules interact.

## Alternatives

- A monolith split by technical role (`controllers/`, `services/`,
  `repositories/` for the whole app). Rejected: contexts get tangled, and
  nothing stops one context from using another's internals.
