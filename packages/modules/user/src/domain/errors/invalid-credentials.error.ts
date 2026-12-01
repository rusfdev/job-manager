import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@job-manager/common";

export class InvalidCredentialsError extends DomainError {
  readonly kind = DomainErrorKind.UNAUTHENTICATED;
  readonly code = "INVALID_CREDENTIALS";

  constructor(options?: DomainErrorOptions) {
    super("Invalid email or password", options);
  }
}
