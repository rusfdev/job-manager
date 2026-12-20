# @job-manager/contracts

Contracts: the single definition of domain concepts used in more than one
place, HTTP API requests and responses, and contracts between modules.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- What nothing outside its module uses stays in the module. Move it here only
  when it is needed outside the module.
- Business rules stay in modules.
- Depends only on `@job-manager/lib`; does not import `@job-manager/common`.
- A schema and its type share one name, without a `Schema` suffix:

  ```ts
  export const JobId = defineId("JobId");
  export type JobId = z.infer<typeof JobId>;
  ```

- A runtime enum is a `z.enum` of its values; code uses the string literals:

  ```ts
  export const JobStatus = z.enum(["new", "applied", "rejected"]).meta({ id: "JobStatus" });
  export type JobStatus = z.infer<typeof JobStatus>;
  ```

## Structure

Folders mirror the modules in `packages/modules`. Each domain folder is its
own entry point; there is no entry point that re-exports every domain.

```text
src/
├── index.ts      entry point "." — re-exports common/ only
├── common/       concepts of no single domain, for example Email
│   └── dto/
└── <module>/     entry point "./<module>", for example jobs/
    ├── index.ts
    └── dto/      requests and responses: <name>-dto.ts
```

Every DTO lives in the `dto/` folder of its domain.

A new module folder also needs a subpath in `exports` in `package.json`.
