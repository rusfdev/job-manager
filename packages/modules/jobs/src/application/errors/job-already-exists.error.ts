import { ConflictError } from "@job-manager/common";

export class JobAlreadyExistsError extends ConflictError {
  readonly code = "JOB_ALREADY_EXISTS";

  constructor(options?: ErrorOptions) {
    super("Job already exists", options);
  }
}
