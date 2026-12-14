# @job-manager/platform

Shared NestJS infrastructure for apps: modules and providers that wire the
framework itself, for example the logger. Apps import it instead of each
writing its own copy.

## Rules

- Depends on NestJS. NestJS packages are peer dependencies, so the app
  decides the version.
- Knows nothing about a specific domain and imports no module package.
- Code that does not need NestJS goes to `@job-manager/lib`,
  `@job-manager/common` or `@job-manager/contracts`.
