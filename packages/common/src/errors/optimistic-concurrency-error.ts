import { BaseError } from "./base-error.js";

export class OptimisticConcurrencyError extends BaseError {
  readonly code = "OPTIMISTIC_CONCURRENCY_ERROR";

  constructor(
    readonly entityId: string,
    options?: ErrorOptions,
  ) {
    super(`Optimistic concurrency error: ${entityId}`, options);
  }
}
