import { InternalError } from "@job-manager/kernel";

export class SourceBrokenError extends InternalError {
  readonly code = "SOURCE_BROKEN";

  constructor(options?: ErrorOptions) {
    super("Source returned an unexpected response", options);
  }
}
