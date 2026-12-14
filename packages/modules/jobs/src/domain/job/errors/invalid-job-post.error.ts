import { ValidationError } from "@job-manager/common";

export class InvalidJobPostError extends ValidationError {
  readonly code = "INVALID_JOB_POST";

  constructor(options?: ErrorOptions) {
    super("Job post is invalid", options);
  }
}
