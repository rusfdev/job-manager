# @job-manager/lib

Technical helpers without domain knowledge.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- No domain knowledge: code that names a business concept does not belong
  here.
- Depends on no other package of the repo.

## Structure

Code is grouped by purpose: one folder per concept, for example `result/`
holds everything about `Result`. Small helpers that fit no single concept go
to `utils/`.

```text
src/
├── index.ts      the only entry point; re-exports every folder below
├── id/           defineId, generateId: an id is a UUID v7
├── result/       Result, ok, err, unwrap
└── utils/        primitive helpers without a concept of their own
```

Every folder has its own `index.ts`. A new folder also needs a re-export in
`src/index.ts`.
