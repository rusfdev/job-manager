import { InternalError } from "@job-manager/common";

export class SourceUnavailableError extends InternalError {
  readonly code = "SOURCE_UNAVAILABLE";

  constructor(options?: ErrorOptions) {
    super("Source is unavailable", options);
  }
}
