import { ValidationError } from "@job-manager/kernel";

export class InvalidJobUrlError extends ValidationError {
  readonly code = "INVALID_JOB_URL";

  constructor(options?: ErrorOptions) {
    super("Job URL must be an absolute https URL", options);
  }
}
