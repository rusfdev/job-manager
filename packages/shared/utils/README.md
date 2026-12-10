# @job-manager/utils

Technical helpers without domain knowledge.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- No domain knowledge: code that names a business concept does not belong
  here.

## Structure

Code is grouped by purpose: one folder per concept, for example `id/` holds
everything about identifiers. A new helper goes into the folder of its
concept; a new concept gets a new folder.

```text
src/
├── index.ts      the only entry point; re-exports every folder below
└── <concept>/    helpers of one concept, for example id/
    └── index.ts
```

Every folder has its own `index.ts`. A new folder also needs a re-export in
`src/index.ts`.
