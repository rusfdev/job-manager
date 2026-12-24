# @job-manager/common

Backend code shared by all modules and apps: errors, DDD base classes, the
logger and the oRPC exception filter.

## Rules

- Backend only: uses NestJS. Frontend code does not import it.
- No domain knowledge: concepts of one domain go to `@job-manager/contract`.
- Depends only on `@job-manager/contract`; does not import modules.
- `@orpc/*` packages are optional peers: an app without an oRPC API does not
  declare them.
- Every error extends `BaseError` and has its own `code`. It keeps what it is
  about, for example `vacancyId`, in a field and in the message, but never
  personal data such as an email.

## Structure

```text
src/
├── index.ts      the only entry point; re-exports everything below
├── date/         toIsoDateTime
├── errors/       BaseError, UniqueConstraintError, OptimisticConcurrencyError
├── filters/      OrpcExceptionFilter
├── logger/       Logger, LoggerModule
├── pagination/   toPage
└── *.ts          AggregateRoot, Entity, ValueObject, CommandHandler, QueryHandler,
                  queue schemas, generateId
```

`OrpcExceptionFilter` answers in the oRPC error format to errors raised outside
a route, for example by guards. Every oRPC controller uses it:
`@UseFilters(OrpcExceptionFilter)`.
