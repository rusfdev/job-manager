import { ValidationError } from "@job-manager/common";

export class InvalidFeedSettingsError extends ValidationError {
  readonly code = "INVALID_FEED_SETTINGS";

  constructor(options?: ErrorOptions) {
    super("Feed settings are invalid for its source", options);
  }
}
