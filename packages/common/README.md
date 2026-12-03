# @job-manager/common

Base code for the Node.js backend. Every server package can import it.

It holds building blocks that do not depend on any framework: the base error
classes and error kinds, the `Result` type, base classes for DDD (entities,
value objects, aggregate roots) and small utilities.

## Rules

- Does not depend on NestJS. Runs in any Node.js process.
- Imports no other workspace package, so there are no dependency cycles.
- Knows nothing about a specific domain.
- Built for the server. Code for the browser goes to
  `@job-manager/contracts`, not here.
- Anything that needs NestJS goes to `@job-manager/platform`.
