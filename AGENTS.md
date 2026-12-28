# AGENTS.md

Personal job-posting manager: collects postings from configurable sources,
helps track and evaluate them. Documentation and code are written in English.

Before you start any task, read the
[simple-english](.claude/skills/simple-english/SKILL.md) skill. Follow it in
every text that you write: documentation, commit messages and replies.

## Commands

First run: copy `.env.example` to `.env` in the root, then `pnpm db:up` and
`pnpm db:migrate`. Bruno has its own `.env.example` in `apps/api/bruno`.

- `pnpm dev` — build the packages once and run the apps in watch mode.
- `pnpm build` — build all apps and packages.
- `pnpm storybook` — run the Storybook of the UI kit at http://localhost:6006.
- `pnpm lint:fix`, `pnpm format:fix` — fix what the checks can fix.
- `pnpm db:up`, `pnpm db:down` — start and stop Postgres and Redis. All
  worktrees share them; development data is kept.
- `pnpm db:generate` — write a migration from changes in the schema.
- `pnpm db:migrate` — apply migrations; needs `pnpm db:up`.
- `pnpm db:studio` — browse the local database.
- `pnpm db:reset` — delete the local data of all worktrees. Ask first.

## Where things are

The code is the source of truth. These lines say what belongs where, not what is
there now.

Before you search inside a package, read its README: it says where to start and
what the code must follow.

- [docs/product.md](docs/product.md) — what the product is for
- [docs/adr/](docs/adr/) — architecture decisions
- `apps/api` — HTTP entry point of the backend; `apps/api/bruno` — requests to
  call it by hand
- `apps/worker` — runs background jobs
- [packages/modules](packages/modules/README.md) — business logic, one package per
  bounded context
- [packages/contract](packages/contract/README.md) — domain schemas and the HTTP
  API contract
- [packages/database](packages/database/README.md) — database schema and
  migrations
- [packages/common](packages/common/README.md) — backend code shared by modules
  and apps
- [packages/lib](packages/lib/README.md) — technical helpers without domain
  knowledge
- [packages/testing](packages/testing/README.md) — shared code for backend tests
- [packages/ui](packages/ui/README.md) — React UI kit: components and themes
- `packages/oxlint-config`, `packages/typescript-config` — shared configs

## Rules

- Do only the current task. Show a plan before changing several files.
- When this file or a README disagrees with the code, follow the code and report it.
- Name things with the words of the domain: one concept, one name.
- Accepted ADRs are binding, all others are history. Read the relevant ones before
  you add a dependency, app, package or import between packages, or change the data
  schema, migrations, a public API, CI or infrastructure. Ask first unless an accepted ADR
  explicitly covers the change.
- If the task or the code contradicts an accepted ADR, stop, name the conflict and
  offer two paths: follow it or propose an ADR that supersedes it.
- Propose a new decision only as an ADR draft with status `proposed`; only a human
  accepts it. A superseding ADR names the one it replaces; in the old one only the
  status line changes, to "Superseded by [link]".
- Follow the [writing-tests](.claude/skills/writing-tests/SKILL.md) skill before
  writing a test or changing what it sets up or checks.
- Follow the [writing-readme](.claude/skills/writing-readme/SKILL.md) skill when a
  package, a folder in `src/`, an entry point or a README changes.
- Apps never import each other; they share code only through `packages/*`.
- Declare versions shared by several workspaces in `catalog:` in
  `pnpm-workspace.yaml`.
- When a package is added, renamed or removed, update `sortImports` in
  `oxfmt.config.ts`.
- Do not write code comments; propose them after the task.
- Never commit secrets or `.env`. Never delete or weaken tests to make them pass.
- Run destructive git operations only on an explicit request.

## Commits

Conventional Commits in the imperative, one line up to 72 characters, one commit
per task, no AI co-authors or trailers. Work in branches, never push to
`main`. Commit, push and rebase only on an explicit request.

## Done means

All four pass, always:

- `pnpm format` — formatting
- `pnpm lint` — linter
- `pnpm check-types` — types
- `pnpm test` — tests; needs `pnpm db:up` and Chromium. To install Chromium, run
  `pnpm --filter @job-manager/ui exec playwright install chromium`
