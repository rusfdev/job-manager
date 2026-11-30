# @job-manager/common

Shared server-side code. Every server package can import it.

## Rules

- Imports no other workspace package, so there are no dependency cycles.
- Knows nothing about the domain.
- Built for the server: NestJS packages are peer dependencies. Code for the
  browser goes to `@job-manager/contracts`, not here.
- Import from a subpath, e.g. `@job-manager/common/result`. The root exports
  nothing.

## Structure

Folders are grouped by purpose. Add others when needed:

- `result/` — success or error results
- `errors/` — base error classes, error kinds, etc.
- `assert/` — runtime checks
- `domain/` — base class for aggregate roots on top of `@nestjs/cqrs`
- `logger/` — NestJS logger module

Each folder has one `index.ts` and an entry in `exports`.
