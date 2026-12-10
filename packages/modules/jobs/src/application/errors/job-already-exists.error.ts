import { ConflictError } from "@job-manager/kernel";

export class JobAlreadyExistsError extends ConflictError {
  readonly code = "JOB_ALREADY_EXISTS";

  constructor(options?: ErrorOptions) {
    super("Job already exists", options);
  }
}
