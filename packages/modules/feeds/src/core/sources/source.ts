import type { Result } from "@job-manager/lib";
import type { SourceKey, SourceSettingsOf } from "@job-manager/contracts/feeds";
import type { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { SourceFailedError } from "../errors/source-failed-error.js";

export type ParsedPost = {
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export type RejectedPost = {
  data: unknown;
  reason: unknown;
};

export type CollectSourceResult = Result<
  {
    posts: ParsedPost[];
    rejected: RejectedPost[];
  },
  SourceFailedError
>;

export interface Source<K extends SourceKey = SourceKey> {
  readonly key: K;
  readonly name: string;
  collect(settings: SourceSettingsOf<K>, signal?: AbortSignal): Promise<CollectSourceResult>;
}
