---
name: architecture-decision-record-skill
description: Use when a user wants to create, write, name, place, or organize an Architecture Decision Record (ADR) in a software project — e.g. "write an ADR for choosing a database", "document this architecture decision", "set up an adr/ or decisions/ directory", "which ADR template should I use", "supersede an old ADR", "review / validate an ADR". Covers picking a template, naming the file, filling in context/decision/consequences, deciding whether a decision even needs an ADR, and validating an existing ADR.
---

# Architecture decision record (ADR) skill

Helps a developer or team create and maintain architecture decision records:
short documents that capture an important architecture decision, the context
that led to it, and its consequences.

This skill is general-purpose: it applies to any repository the user is
working in, not just this one. `reference/templates.md` and
`reference/writing-guide.md` are self-contained — no need to read the rest of
this repo to use them.

## 1. Decide if this decision deserves an ADR

Not every decision needs one. Recommend an ADR when the decision:

- Is architecturally significant (affects structure, external interfaces,
  quality attributes, or is expensive/risky to reverse).
- Needs to be understood by future developers who weren't in the room.
- Involved real trade-offs worth recording (not a one-line style choice
  already covered by a linter or style guide).

Skip an ADR when the decision is tiny, self-contained, single-developer,
already covered by policy/standards, or purely a temporary workaround/POC.

If the user is unsure, ask what the decision is and who needs to understand
"why" later — that usually settles it.

## 2. Find or create the ADR directory

Look for an existing convention first:

```sh
git ls-files | grep -iE '(^|/)(adr|adrs|decisions?)(/|$)'
```

- If one exists, follow its naming/format/numbering so far.
- If none exists, ask the user (or default to) a top-level `decisions/` or
  `adr/` directory. Some teams prefer `decisions/` because the word
  "architecture" and the abbreviation "ADR" put some contributors off,
  while "decisions" invites broader use (vendor, planning, scheduling
  decisions too).
- Some projects number files (`0001-choose-database.md`, adr-tools style);
  others don't. Match what's already there; otherwise unnumbered
  present-tense file names (see below) are simplest to start with.

## 3. Name the file

Convention used across this ecosystem:

- A present-tense imperative verb phrase, e.g. `choose-database.md`,
  `format-timestamps.md`, `manage-passwords.md`, `handle-exceptions.md`.
- Lowercase with dashes.
- `.md` extension.
- If the project numbers ADRs, prefix with a zero-padded sequence number,
  e.g. `0007-choose-database.md`.

## 4. Pick a template

Ask the user's preference, or pick based on the shape of the decision — see
`reference/templates.md` for the full skeletons. Quick guide:

| Situation                                                                                | Template                                                    |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Default / most teams / unsure                                                            | **Nygard** — Title, Status, Context, Decision, Consequences |
| Want lightweight options-with-pros/cons                                                  | **MADR**                                                    |
| Enterprise, need traceability to requirements/principles                                 | **Tyree & Akerman**                                         |
| Fast executive sign-off on a narrow technical choice (a library, a model, a CI strategy) | **ITD** (Important Technical Decision)                      |
| Vendor/tool selection with cost, SWOT, stakeholder opinions                              | **Business case**                                           |
| Want a one-paragraph "Y-statement" style summary plus narrative                          | **Alexandrian pattern**                                     |
| Need formal, testable non-functional requirements language                               | **Planguage**                                               |
| Contributing to / matching EdgeX Foundry conventions                                     | **EdgeX**                                                   |
| Full architecture documentation, ADR is one section of it                                | **arc42** (§9)                                              |
| Want a lightweight traffic-light options-comparison table                                | **Gareth Morgan**                                           |
| Want an "Options → Options Analysis → Recommendation" narrative flow                     | **GIG Cymru NHS Wales**                                     |

When in doubt, default to Nygard — it's the simplest, most widely recognized,
and easiest for a team to adopt without tooling.

## 5. Write it well

Load `reference/writing-guide.md` for the fuller checklist. The essentials:

- **One decision per ADR.** Apply the independence test before drafting:
  list every rule the Decision will contain and ask, for each, whether it
  could be accepted, rejected or superseded while the others stay. If yes,
  it is a separate decision and gets its own ADR. Rules that only implement
  the main decision (its mechanism, scope, exceptions) stay. A principle that
  reaches beyond the decision's scope is its own ADR. When the user's input
  holds several decisions, show the split and agree on it before drafting.
- **Context** names the forces the decision rests on, not the current state.
- **Decision** should state the chosen direction plainly, not hedge.
- **Consequences** cover what gets easier, what gets harder and follow-on
  ADRs. Nothing the decision does not imply.
- **Timeless.** The `Date` line is the only time marker. No "today",
  "currently", "yet"; no lists of what exists ("several apps use the
  module", not "the API and the worker use it"); no predictions. A changing
  figure the decision rests on gets a source and an absolute date.
- **Verified.** Every claim comes from the user, the repository or a cited
  document. An unverifiable claim is removed.
- **Links** point only to files in `docs/` or to external resources.
- Give the record a status: `proposed | accepted | rejected | deprecated |
superseded by <link>`.
- **Self-check loop (mandatory).** After writing or changing an ADR, run
  step 7 and fix every finding until a pass is clean. Only then show the
  ADR. If a fix needs the user, ask.

## 6. Handle supersession, not silent edits

ADRs are usually treated as immutable once accepted (some teams instead
prefer a "living document" with dated addenda — ask if unsure which this
team wants). When a new decision replaces an old one:

1. Create a new ADR file describing the new decision.
2. Update the old ADR's Status to `Superseded by [new-adr](path)`.
3. Link back from the new ADR's Status/Links section:
   `Supersedes [old-adr](path)`.

## 7. Validate an existing ADR

Run the checks in order and report the first failed one before the rest:

1. **One decision (blocker).** Apply the independence test from step 5 to
   every rule in Decision and show a table: rule, independent or not,
   proposed ADR. Signs of a bundle: the title does not cover a rule, a rule
   has no reason in Context, no alternative addresses a rule. If it fails,
   propose the split and stop; other findings wait until it is fixed.
2. Timeless, verified, links (step 5).
3. Every rule in Decision has a reason in Context and a rejected
   alternative. Rules that implement the main decision share its reason and
   alternatives. Alternatives cover only this ADR's decision.
4. Decision does not hedge: no "wherever possible", "should", "try to".
5. Consequences cover what gets easier, what gets harder, required work
   ("a lint rule has to enforce X", not "X is not set up yet") and
   follow-on decisions.
6. File name, status, date and sections match the project's convention.

Report: the verdict, then one line per finding: problem and fix.

## 8. Optional: wire it into pull requests

If the user wants ADR presence enforced or automatically surfaced on PRs,
mention (don't set these up unprompted):

- [ADR Guard](https://github.com/chohan-sarmad-ali/delivery-gates) — GitHub
  Action that fails a PR when watched code paths change without an
  ADR being added/updated. Supports `ADR-Exempt:` waivers.
- [Decision Guardian](https://github.com/DecispherHQ/decision-guardian) —
  surfaces relevant existing decision records on a PR touching that code.

Full background, more templates, and further reading live in the
[architecture-decision-record repo](https://github.com/joelparkerhenderson/architecture-decision-record).
