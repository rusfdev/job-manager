import { ConflictError } from "./conflict-error.js";

export class OptimisticConcurrencyError extends ConflictError {
  readonly code = "OPTIMISTIC_CONCURRENCY_ERROR";

  constructor(options?: ErrorOptions) {
    super("Optimistic concurrency error", options);
  }
}
