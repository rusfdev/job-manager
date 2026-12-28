import { BaseError } from "@job-manager/common";

export class InvalidCredentialsError extends BaseError {
  readonly code = "INVALID_CREDENTIALS";

  constructor(options?: ErrorOptions) {
    super("Invalid email or password", options);
  }
}
