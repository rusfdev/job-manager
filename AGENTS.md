# AGENTS.md

Personal job-posting manager: collects postings from configurable sources,
helps track and evaluate them. Details: [docs/product.md](docs/product.md)

Documentation and code are written in English.

## Commands

- First run: copy `.env.example` to `.env` in the repository root. The apps and
  drizzle-kit read this file. Bruno has its own in apps/api/bruno.
- `pnpm dev` — build packages once and run the apps in watch mode.
- `pnpm build` — build all apps and packages.
- `pnpm check-types` — type-check all workspaces.
- `pnpm test` — run tests in all workspaces; needs `pnpm db:up` first.
- `pnpm lint` / `pnpm lint:fix` — lint with oxlint; fix what it can.
- `pnpm format` / `pnpm format:fix` — check formatting with oxfmt; fix it.
- `pnpm db:up` — start Postgres and Redis in Docker, for development and for
  tests. All worktrees share them.
- `pnpm db:down` — stop Postgres and Redis for all worktrees; development data
  is kept.
- `pnpm db:reset` — delete the local data of all worktrees, start Postgres and
  Redis and apply migrations.
- `pnpm db:migrate` — apply pending migrations; needs `pnpm db:up` first.
- `pnpm db:studio` — browse the local database in Drizzle Studio.
- `pnpm db:generate` — write a migration from schema changes in
  packages/database.

## Where things are

- [docs/product.md](docs/product.md) — product description
- [docs/adr/](docs/adr/) — architecture decisions
- apps/api — NestJS HTTP API on oRPC; apps/api/bruno — Bruno collection
- apps/worker — NestJS worker: feed scheduler tick and collector
- [packages/database](packages/database/README.md) — database
  schema and migrations
- [packages/lib](packages/lib/README.md) — technical helpers without domain
  knowledge
- [packages/common](packages/common/README.md) — backend code shared by modules
  and apps: errors, DDD building blocks, logger, oRPC exception filter
- [packages/contract](packages/contract/README.md) — schemas and types of
  domain concepts and the HTTP API contract, one entry point
- [packages/testing](packages/testing/README.md) — shared code for backend tests
- [packages/modules](packages/modules/README.md) — modules, one per bounded
  context: what a module is, its folders and how it is linted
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
- Always: before writing a test or changing what it sets up or checks, follow
  the [writing-tests](.claude/skills/writing-tests/SKILL.md) skill.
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
