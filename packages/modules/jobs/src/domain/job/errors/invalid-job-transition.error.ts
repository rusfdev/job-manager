import { type JobStatus, type JobTransition, ConflictError } from "@job-manager/kernel";

export class InvalidJobTransitionError extends ConflictError {
  readonly code = "INVALID_JOB_TRANSITION";

  constructor(transition: JobTransition, status: JobStatus, options?: ErrorOptions) {
    super(`Cannot ${transition} a job in status: ${status}`, options);
  }
}
