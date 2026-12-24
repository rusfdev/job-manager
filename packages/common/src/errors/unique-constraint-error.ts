import { BaseError } from "./base-error.js";

export class UniqueConstraintError extends BaseError {
  readonly code = "UNIQUE_CONSTRAINT_VIOLATED";

  constructor(options?: ErrorOptions) {
    super("Unique constraint violated", options);
  }
}
