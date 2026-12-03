# AGENTS.md

Personal job-posting manager: collects postings from configurable sources,
helps track and evaluate them. Details: [docs/product.md](docs/product.md)

Documentation and code are written in English.

## Commands

- First run: copy every `.env.example` in the repo to `.env` next to it.
- `pnpm dev` — build packages once and run the apps in watch mode.
- `pnpm build` — build all apps and packages.
- `pnpm check-types` — type-check all workspaces.
- `pnpm test` — run unit tests in all workspaces.
- `pnpm lint` / `pnpm lint:fix` — lint with oxlint; fix what it can.
- `pnpm format` / `pnpm format:fix` — check formatting with oxfmt; fix it.
- `pnpm db:up` — start Postgres in Docker.
- `pnpm db:down` — stop Postgres; data is kept.
- `pnpm db:reset` — delete all local data, start Postgres and apply
  migrations.
- `pnpm db:migrate` — apply pending migrations; needs `pnpm db:up` first.
- `pnpm db:studio` — browse the local database in Drizzle Studio.
- `pnpm db:generate` — write a migration from schema changes in
  packages/database.

## Where things are

- [docs/product.md](docs/product.md) — product description
- [docs/adr/](docs/adr/) — architecture decisions
- apps/api — NestJS API; apps/api/bruno — Bruno collection
- [packages/common](packages/common/README.md) — base code for the Node.js
  backend, no NestJS
- [packages/database](packages/database/README.md) — database
  schema and migrations
- [packages/contracts](packages/contracts/README.md) — everything that
  crosses a module boundary
- [packages/platform](packages/platform/README.md) — shared NestJS
  infrastructure for apps
- packages/modules/user — user module: domain, commands, persistence;
  password hashing through a port
- apps/api/src/auth — session authentication and the auth HTTP controller
- packages/modules/vacancy — vacancy module, one package with subpaths:
  `/core` (domain, commands, queries, persistence), `/api` (HTTP controller)
- packages/oxlint-config, packages/typescript-config — shared lint
  and TypeScript configs

## Decisions

- Architecture decisions live in [docs/adr/](docs/adr/). Only ADRs with status
  accepted are in force; superseded, rejected and deprecated are history, not
  rules.
- Read the relevant accepted ADRs before you: add a dependency; create a
  package, an application or the project skeleton; change the data schema or
  migrations; change a public API; add an import between packages; change CI
  or infrastructure.
- If a task contradicts an accepted ADR, stop, name the conflict and offer two
  paths: follow the ADR, or write a new ADR that supersedes it.
- A new architecture decision is proposed only as an ADR draft with status
  proposed. A human sets the status to accepted.
- When superseding an ADR: the new one states which ADR it supersedes; in the
  old one only the status line changes to "Superseded by [link]", the content
  stays untouched.

## Commits

- One line in Conventional Commits, up to 72 characters, imperative mood.
- One commit per task.
- No AI co-authors or agent trailers.
- Never push to main; work in branches.
- No commit, push or rebase without an explicit request.

## Boundaries

- Always: do only the current task; before changing several files, show a plan.
- Always: declare versions of dependencies shared by several workspaces in
  catalog: in pnpm-workspace.yaml, not in a package's package.json.
- Always: when adding, renaming or removing a package, update its import
  groups in sortImports in oxfmt.config.ts.
- Ask first: anything from the list in "Decisions" unless an accepted ADR
  explicitly covers it.
- Never: write code comments; propose them after the task instead.
- Never: import one application from another; apps/* are connected only
  through packages/*.
- Never: commit secrets or .env; delete or weaken tests to make them pass; set
  an ADR status to accepted; run destructive git operations (force push,
  reset --hard) without an explicit request.
