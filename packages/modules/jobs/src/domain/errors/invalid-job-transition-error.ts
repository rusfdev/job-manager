import { ConflictError } from "@job-manager/common";
import type { JobStatus, JobTransition } from "@job-manager/contracts/jobs";

export class InvalidJobTransitionError extends ConflictError {
  readonly code = "INVALID_JOB_TRANSITION";

  constructor(transition: JobTransition, status: JobStatus, options?: ErrorOptions) {
    super(`Cannot ${transition} a job in status: ${status}`, options);
  }
}
