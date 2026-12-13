import type { Result } from "@job-manager/utils";
import type { SourceKey, SourceSettingsOfType, SourceType } from "@job-manager/kernel";
import type { JobPost } from "../../domain/job/job-post.js";
import type { SourceFailedError } from "../errors/source-failed.error.js";

export type CollectSourceResult = Result<JobPost[], SourceFailedError>;

export interface Source<T extends SourceType = SourceType> {
  readonly key: SourceKey;
  readonly type: T;
  readonly name: string;
  collect(settings: SourceSettingsOfType<T>): Promise<CollectSourceResult>;
}
