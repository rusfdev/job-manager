# @job-manager/kernel

Shared domain vocabulary: IDs, enums and constrained primitives with their
public limits. Used by the domain, the database schema, contracts and the
frontend. Runs in Node, the browser and the worker.

## Usage

```ts
import { JobId, JobStatus, Email } from "@job-manager/kernel";
```

## Rules

- Add only values whose form other packages or the frontend must know.
  Behavior and business rules stay in modules.
- No Node, browser or framework APIs. The only dependency is `zod`.
- Give each schema `.meta({ id })` with its name, so OpenAPI shows it as a
  named component instead of an inline copy.

## Structure

- `src/index.ts` — the only entry point of the package.
- `src/common` — shared by all modules.
- `src/<module>` — one module, files directly in the folder.

Each module has one barrel: `src/<module>/index.ts`.
A new module also needs a re-export in `src/index.ts`.
Names are shared across all modules, so keep them unique.
