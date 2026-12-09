import { NotFoundError } from "@job-manager/common";

export class FeedNotFoundError extends NotFoundError {
  readonly code = "FEED_NOT_FOUND";

  constructor(options?: ErrorOptions) {
    super("Feed not found", options);
  }
}
