# @job-manager/common

Backend code shared by all modules and apps.

## Rules

- Backend only: uses NestJS. Frontend code does not import it.
- No domain knowledge: concepts of one domain go to `@job-manager/contract`.
- Depends only on `@job-manager/contract`; does not import modules.
- `@orpc/*` packages are optional peers: an app without an oRPC API does not
  declare them.
- Every oRPC controller uses `@UseFilters(OrpcExceptionFilter)`.
- Every error extends `BaseError` and has its own `code`. It keeps what it is
  about, for example `vacancyId`, in a field and in the message, but never
  personal data such as an email.

## Structure

```text
src/
├── index.ts      the only entry point; re-exports everything below
├── <purpose>/    one folder per purpose, for example errors/ or logger/
│   └── index.ts  exports what the folder shares
└── *.ts          base types and schemas without a folder
```
