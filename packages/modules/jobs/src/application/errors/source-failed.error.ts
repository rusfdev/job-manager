import { InternalError } from "@job-manager/kernel";

export class SourceFailedError extends InternalError {
  readonly code = "SOURCE_FAILED";

  constructor(options?: ErrorOptions) {
    super("Source failed", options);
  }
}
