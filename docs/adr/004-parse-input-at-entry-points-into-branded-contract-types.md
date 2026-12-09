# 004. Parse input at entry points into branded contract types

## Status

accepted

Date: 2026-12-09

## Context

`packages/contracts` holds the schemas of everything that crosses a module
boundary. Clients and OpenAPI see only the rules these schemas show.

Data enters a module through its entry points (HTTP, MCP or jobs, see
[003](003-keep-entry-points-in-module-packages.md)) and through adapters that
bring in outside data.

A rule kept in two places drifts.

TypeScript compares types by structure: a plain string fits wherever a string
is expected. A [brand](https://zod.dev/api#branded-types) makes a parsed value
a type of its own.

A schema checks the type, format and limits of a value. It cannot check rules
that need state or other data, such as an allowed status transition or a
duplicate job.

## Decision

Contract schemas are the only definition of valid input.

- Every entry point parses its input with these schemas before it calls the
  application. Adapters that bring in outside data are entry points too.
- Every primitive in contracts is a branded type, except an enum, whose type
  lists the allowed values.
- The application and the domain trust branded types and check only rules a
  schema cannot check. A validation error comes only from a schema at an
  entry point.

## Consequences

- Each input rule lives only in contracts. Clients see every limit, and
  changing one changes the published contract.
- The compiler rejects an unparsed primitive. It does not protect DTO fields
  that are not primitives. Follow-on decision: how such fields reach the
  domain.
- The database schema gives columns branded types: the module writes only
  parsed values. Tightening a limit needs a migration of stored data.
- Tests build branded values through the schemas.

## Alternatives

- Value objects validate their values, and the contract describes only the
  shape of the data. Rejected: clients do not see the limits.
- Checks in both the contract and the domain. Rejected: the copies drift.
- Plain types, with review checking that values are parsed. Rejected: the
  compiler does not catch a missed parse.
- The application parses its input. Rejected: its signatures would take plain
  types.
