import { ValidationError } from "@job-manager/common";

export class UnknownSourceError extends ValidationError {
  readonly code = "UNKNOWN_SOURCE";

  constructor(options?: ErrorOptions) {
    super("Unknown source", options);
  }
}
