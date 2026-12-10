import { ValidationError } from "@job-manager/kernel";

export class InvalidFeedSettingsError extends ValidationError {
  readonly code = "INVALID_FEED_SETTINGS";

  constructor(options?: ErrorOptions) {
    super("Feed settings must have at least one keyword", options);
  }
}
