import { ConflictError } from "@job-manager/common";

export class FeedSourceUnsupportedError extends ConflictError {
  readonly code = "FEED_SOURCE_UNSUPPORTED";

  constructor(options?: ErrorOptions) {
    super("Feed source is no longer supported", options);
  }
}
