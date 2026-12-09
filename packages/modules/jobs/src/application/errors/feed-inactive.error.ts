import { ConflictError } from "@job-manager/common";

export class FeedInactiveError extends ConflictError {
  readonly code = "FEED_INACTIVE";

  constructor(options?: ErrorOptions) {
    super("Feed is inactive", options);
  }
}
