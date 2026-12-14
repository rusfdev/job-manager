# 004. Structure each module in layers

## Status

accepted

Date: 2026-12-14

## Context

The application has several entry points. They share one core: business
rules and use cases. The core has to be independent of the entry points and
of the framework they are built on.

NestJS DI resolves constructor dependencies by runtime tokens and decorator
metadata.

## Decision

A module is split into layers. `domain` and `application` are the core; the
other layers are adapters around it. The `module` lint preset of
`@job-manager/oxlint-config` checks these rules.

- `domain` — business rules. Imports no other layer and no framework.
- `application` — use cases. Imports `domain` and no framework.
- `infrastructure` — implementations of ports, built on the framework: access
  to the database and external services. Imports `domain` and `application`.
- `presentation/<entry point>` — adapters of one entry point. Imports all
  other layers.
- A port is an interface. A port that NestJS injects has a `Symbol` token
  exported from the same file.
- Core classes have no decorators and get dependencies through the
  constructor. `<name>.module.ts` binds tokens to implementations and builds
  application classes with `useFactory`.

## Consequences

- All entry points use one core; an entry point adds only its adapters.
- The dependencies of every use case are visible in `<name>.module.ts`.

## Alternatives

- Vertical slices: a folder per command or query. Rejected: a core shared by
  several entry points fits layers more naturally than slices.
- Use cases as NestJS providers with `@Injectable()` and abstract classes as
  ports. Rejected: dependencies come from decorator metadata, `application`
  imports NestJS and ports become runtime values.
