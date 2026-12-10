import { ConflictError } from "@job-manager/kernel";

export class FeedAlreadyExistsError extends ConflictError {
  readonly code = "FEED_ALREADY_EXISTS";

  constructor(options?: ErrorOptions) {
    super("Feed with the same source and settings already exists", options);
  }
}
