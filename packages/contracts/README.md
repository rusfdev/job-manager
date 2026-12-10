# @job-manager/contracts

Everything that crosses a module boundary: DTOs, events and errors. Runs in
Node, the browser and the worker. IDs, enums and constrained primitives live
in [@job-manager/kernel](../kernel/README.md).

## Usage

```ts
import { ApiErrorDto, SignInDto, JobDto } from "@job-manager/contracts";
```

## Rules

- Add only what other modules or the frontend need.
- No Node, browser or framework APIs.
- Give each schema `.meta({ id })` with its name, so OpenAPI shows it as a
  named component instead of an inline copy.

## Structure

- `src/index.ts` — the only entry point of the package.
- `src/common` — shared by all modules.
- `src/<module>` — one module. DTO files (`*.dto.ts`) lie directly in the
  module folder.

Add other folders when needed:

- `events/` — events between modules
- `errors/` — error classes, error codes, etc.

Each module has one barrel: `src/<module>/index.ts`.
A new module also needs a re-export in `src/index.ts`.
Names are shared across all modules, so keep them unique.
