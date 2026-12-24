import { BaseError } from "@job-manager/common";

export class SourceFailedError extends BaseError {
  readonly code = "SOURCE_FAILED";

  constructor(options?: ErrorOptions) {
    super("Source failed", options);
  }
}
