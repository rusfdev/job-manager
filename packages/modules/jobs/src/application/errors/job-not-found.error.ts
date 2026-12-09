import { NotFoundError } from "@job-manager/common";

export class JobNotFoundError extends NotFoundError {
  readonly code = "JOB_NOT_FOUND";

  constructor(options?: ErrorOptions) {
    super("Job not found", options);
  }
}
