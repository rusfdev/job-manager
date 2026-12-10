import { ValidationError } from "@job-manager/kernel";

export class UnknownSourceError extends ValidationError {
  readonly code = "UNKNOWN_SOURCE";

  constructor(options?: ErrorOptions) {
    super("Unknown source", options);
  }
}
