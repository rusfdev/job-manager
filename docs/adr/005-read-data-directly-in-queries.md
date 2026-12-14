# 005. Read data directly in queries

## Status

accepted

Date: 2026-12-14

## Context

A read returns flat data for a response. It checks no business rules.

A write loads the domain model, because the domain model checks the business
rules.

## Decision

A read is a query in `application/queries`. It reads the database directly
with Drizzle and returns DTOs. It does not use the domain model or
repositories. The `module` lint preset of `@job-manager/oxlint-config` allows
queries, and only them in `application`, to import the database.

## Consequences

- A read is one query: no loading of aggregates and no mapping from the
  domain model to DTOs.
- Queries are coupled to the database schema and Drizzle; there is no
  abstraction over the database for reads.

## Alternatives

- Read through repositories and the domain model, then map to DTOs.
  Rejected: it loads and maps the domain model for data that checks no
  business rules.
