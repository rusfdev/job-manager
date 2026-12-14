import { InternalError } from "@job-manager/common";

export class SourceFailedError extends InternalError {
  readonly code = "SOURCE_FAILED";

  constructor(options?: ErrorOptions) {
    super("Source failed", options);
  }
}
