import { ConflictError } from "@job-manager/common";

export class EmailAlreadyExistsError extends ConflictError {
  readonly code = "EMAIL_ALREADY_EXISTS";

  constructor(options?: ErrorOptions) {
    super("Email already exists", options);
  }
}
