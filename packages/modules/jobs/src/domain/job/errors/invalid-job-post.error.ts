import { ValidationError } from "@job-manager/kernel";

export class InvalidJobPostError extends ValidationError {
  readonly code = "INVALID_JOB_POST";

  constructor(options?: ErrorOptions) {
    super("Job post must have a non-empty position and description", options);
  }
}
