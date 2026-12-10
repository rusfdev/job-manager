# @job-manager/kernel

Shared kernel: the single definition of domain concepts used in more than one
place. Also the base building blocks of the domain that belong to no module.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- What nothing outside its module uses stays in the module. Move it here only
  when it is needed outside the module.
- Business rules stay in modules.

## Structure

```text
src/
├── index.ts      the only entry point; re-exports every folder below
├── common/       shared by all modules: common concepts and base building blocks
│   └── index.ts
└── <module>/     concepts of one module, named after it, for example jobs/
    └── index.ts
```

Every folder has its own `index.ts`. A new module folder also needs a
re-export in `src/index.ts`.
