import { BaseError } from "@job-manager/common";
import type { FeedId } from "@job-manager/contract";

export class FeedNotFoundError extends BaseError {
  readonly code = "FEED_NOT_FOUND";

  constructor(
    readonly feedId: FeedId,
    options?: ErrorOptions,
  ) {
    super(`Feed not found: ${feedId}`, options);
  }
}
