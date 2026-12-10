import type { Result } from "@job-manager/utils";
import type { SourceKey, SourceSettingsOfType, SourceType } from "@job-manager/kernel";
import type { JobPost } from "../../domain/job/job-post.js";
import type { SourceBrokenError } from "../errors/source-broken.error.js";
import type { SourceUnavailableError } from "../errors/source-unavailable.error.js";

export type ParseSourceResult = Result<JobPost[], SourceUnavailableError | SourceBrokenError>;

export interface Source<T extends SourceType = SourceType> {
  readonly key: SourceKey;
  readonly type: T;
  readonly name: string;
  parse(settings: SourceSettingsOfType<T>): Promise<ParseSourceResult>;
}
