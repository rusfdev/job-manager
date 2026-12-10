import { UnauthenticatedError } from "@job-manager/kernel";

export class InvalidCredentialsError extends UnauthenticatedError {
  readonly code = "INVALID_CREDENTIALS";

  constructor(options?: ErrorOptions) {
    super("Invalid email or password", options);
  }
}
