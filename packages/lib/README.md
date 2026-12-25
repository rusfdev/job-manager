# @job-manager/lib

Technical helpers without domain knowledge.

## Rules

- Isomorphic: runs on the frontend and the backend. No Node, browser or
  framework APIs.
- No domain knowledge: code that names a business concept does not belong
  here.
- Depends on no other package of the repo.

## Structure

A set of small libraries, one folder and one entry point per topic, for example
`@job-manager/lib/result`. There is no common entry point and no folder for
helpers without a topic.

```text
src/
├── assert/   guards against cases that must not happen
├── id/       identifiers: an id is a UUID v7
├── result/   success or error as a value
└── time/     durations in milliseconds
```

A new topic also needs an entry in `exports` of `package.json`.
