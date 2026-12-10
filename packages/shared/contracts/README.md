# @job-manager/contracts

DTO contracts: HTTP API requests and responses, and contracts between modules.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- Reuse shared domain concepts; do not redefine them.

## Structure

```text
src/
├── index.ts          the only entry point; re-exports every folder below
├── common/           shared by all modules
│   └── index.ts
└── <module>/         contracts of one module, named after it, for example jobs/
    └── index.ts
```

Every folder has its own `index.ts`. A new module folder also needs a
re-export in `src/index.ts`.
