import { InternalError } from "./internal-error.js";

export class UniqueConstraintError extends InternalError {
  readonly code = "UNIQUE_CONSTRAINT_VIOLATED";

  constructor(options?: ErrorOptions) {
    super("Unique constraint violated", options);
  }
}
