import { BaseError } from "@job-manager/common";
import type { SourceKey } from "@job-manager/contract";

export class UnknownSourceError extends BaseError {
  readonly code = "UNKNOWN_SOURCE";

  constructor(
    readonly sourceKey: SourceKey,
    options?: ErrorOptions,
  ) {
    super(`Unknown source: ${sourceKey}`, options);
  }
}
