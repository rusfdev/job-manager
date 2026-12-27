import { err, ok, type Result } from "@job-manager/lib/result";
import { minutesToMs } from "@job-manager/lib/time";
import { BaseError } from "@job-manager/common";
import {
  type FeedInterval,
  FeedSource,
  type SourceKey,
  SOURCES,
  type SourceSettings,
} from "@job-manager/contract";

export class InvalidSourceSettingsError extends BaseError {
  readonly code = "INVALID_SOURCE_SETTINGS";
  constructor(options?: ErrorOptions) {
    super("Settings are invalid for the source", options);
  }
}

export function toFeedSource(
  key: SourceKey,
  settings: SourceSettings,
): Result<FeedSource, InvalidSourceSettingsError> {
  const definition = SOURCES.find((source) => source.key === key);
  const source = FeedSource.safeParse({ key, name: definition?.name, settings });
  if (!source.success) return err(new InvalidSourceSettingsError({ cause: source.error }));
  return ok(source.data);
}

export function scheduleNextCollection(collectedAt: Date, interval: FeedInterval): Date {
  return new Date(collectedAt.getTime() + minutesToMs(interval));
}
