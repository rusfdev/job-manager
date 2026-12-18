import type { Result } from "@job-manager/lib";
import type { SourceKey, SourceSettingsOf } from "@job-manager/contracts/feeds";
import type { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { SourceFailedError } from "../errors/source-failed-error.js";

export type SourcePost = {
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export type RejectedPost = {
  raw: unknown;
  reason: unknown;
};

export type CollectSourceResult = Result<
  {
    posts: SourcePost[];
    rejected: RejectedPost[];
  },
  SourceFailedError
>;

export const SOURCES = Symbol("Sources");

export interface Source<K extends SourceKey = SourceKey> {
  readonly key: K;
  readonly name: string;
  collect(settings: SourceSettingsOf<K>, signal?: AbortSignal): Promise<CollectSourceResult>;
}
