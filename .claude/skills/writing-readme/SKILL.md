---
name: writing-readme
description: Structure and checklist for package README files. Use when writing or reviewing a README, or when a package, a folder in src, an entry point or a documented command or rule changes, even if the user does not mention documentation.
---

# Writing a README

A README describes the general purpose of a package. The code is the source of
truth about what exists now.

If someone adds, deletes or renames any class, function or file, the README must
stay true without a change.

## Structure

```markdown
# <package name>

<What the package is for. What does not belong here, and where to find it.>

## Structure

- `<folder>/`: <what belongs here>

## Commands

- `<command>`: <what it does, what it needs first>

## Rules

- <Rule>, because <reason>.
```

Only the title and the first paragraph are required. Delete empty sections.

If every task needs a rule, write it in `AGENTS.md`, because an agent can work
without opening the README.

After you rename or delete a package, a folder or a command, run
`git grep -n "<old name>" -- "*.md"` and correct what it finds, except in accepted
ADRs.

## Checklist

An agent that did not write the README does the review. Give it only the README
and this skill. For each point it writes "yes", "no" or "not applicable", and the
proof. An answer without proof is a "no".

1. The first paragraph says what the package is for. Proof: a quote.
2. The README says what does not belong here and where to find it. Proof: a quote.
3. It names no class, function or file of this repository, except links to
   documents. Proof: a list of all names in the text and their kinds.
4. Every line stays true if any class, function or file is added, deleted or
   renamed. Proof: the result for each line.
5. Each folder exists and has a role, not a list of its contents. Proof: the
   output of `ls`.
6. Each command exists, and the reader cannot guess it. Proof: the line from
   `package.json`.
7. Each rule is true, has a reason, and no tool checks it. Proof: the place in the
   code.
8. There is no overview, retelling of the code, history or plan. Proof: the lines
   that fail, or "none".
9. Every link opens, and `AGENTS.md` links to the README. Proof: the result for
   each link.
10. `pnpm format` passes. Proof: its output.

If one answer is "no", correct the README and repeat the review. Show the answers
to the user, do not write them in the README.
