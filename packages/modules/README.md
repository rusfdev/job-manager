# Modules

These packages contain the business logic. Each bounded context (domain) has one package.

Dependencies between contexts go in one direction only. A package has a root entry point
only when another context needs it.

The [lint rules for imports](../oxlint-config/src/module.ts) define what each part of a
package can import. Read them before you add an import or a new folder in `src/`.
