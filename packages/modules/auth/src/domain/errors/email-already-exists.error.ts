import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@job-manager/common";

export class EmailAlreadyExistsError extends DomainError {
  readonly kind = DomainErrorKind.CONFLICT;
  readonly code = "EMAIL_ALREADY_EXISTS";

  constructor(options?: DomainErrorOptions) {
    super("Email already exists", options);
  }
}
