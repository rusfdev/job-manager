import type { Result } from "@job-manager/lib/result";
import type {
  SourceKey,
  SourceSettingsOf,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import type { SourceFailedError } from "../errors/source-failed-error.js";

export type ParsedPost = {
  url: VacancyUrl;
  position: VacancyPosition;
  description: VacancyDescription;
};

export type RejectedPost = {
  data: unknown;
  reason: unknown;
};

export type CollectedPosts = {
  posts: ParsedPost[];
  rejected: RejectedPost[];
};

export type CollectSourceResult = Result<CollectedPosts, SourceFailedError>;

export interface SourceCollector<K extends SourceKey = SourceKey> {
  readonly key: K;
  collect(settings: SourceSettingsOf<K>, signal?: AbortSignal): Promise<CollectSourceResult>;
}
