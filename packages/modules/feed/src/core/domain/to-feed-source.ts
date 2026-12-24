import { FeedSource, type SourceKey, SOURCES } from "@job-manager/contract";

export function toFeedSource(key: SourceKey, settings: unknown): FeedSource {
  const definition = SOURCES.find((source) => source.key === key);
  return FeedSource.parse({ key, name: definition?.name, settings });
}
