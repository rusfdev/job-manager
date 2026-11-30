# @job-manager/contracts

Everything that crosses a module boundary: DTOs, primitives, events and
errors. Runs in Node, the browser and the worker.
See [ADR 0004](../../docs/adr/0004-keep-contracts-in-one-package.md).

## Usage

```ts
import { ApiErrorDto } from "@job-manager/contracts";
import { SignInDto } from "@job-manager/contracts/auth";
import { VacancyDto } from "@job-manager/contracts/vacancy";
```

## Rules

- Add only what other modules or the frontend need.
- No Node, browser or framework APIs.
- Give each schema `.meta({ id })` with its name, so OpenAPI shows it as a
  named component instead of an inline copy.

## Structure

- `src/common` — shared by all modules, exported from `@job-manager/contracts`.
- `src/<module>` — one module, exported from `@job-manager/contracts/<module>`.

Example of a module folder. Add other folders when needed:

- `dto/` — request and response types & schemas
- `model/` — IDs, enums, value objects
- `events/` — events between modules
- `errors/` — error classes, error codes, etc.

Each module has one barrel: `src/<module>/index.ts`.
A new module also needs an entry in `exports`.
