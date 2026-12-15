# @job-manager/common

Building blocks shared by all modules: errors, DDD base classes and ports.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- No domain knowledge: concepts of one domain go to `@job-manager/contracts`.
- A port is an interface; its implementation lives elsewhere, for example
  the logger in `@job-manager/platform`.
- Does not import `@job-manager/contracts`.

## Structure

```text
src/
├── index.ts      the only entry point; re-exports everything below
├── errors/       AppError, ErrorKind and the base error per kind
├── logger/       Logger port
└── *.ts          AggregateRoot, Entity, ValueObject, CommandHandler, QueryHandler
```
