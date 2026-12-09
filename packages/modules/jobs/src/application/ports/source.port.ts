import type { Result } from "@job-manager/common";
import type { SourceKey } from "@job-manager/contracts";
import type { FeedSettings } from "../../domain/feed/feed-settings.js";
import type { JobPost } from "../../domain/job/job-post.js";
import type { SourceBrokenError } from "../errors/source-broken.error.js";
import type { SourceUnavailableError } from "../errors/source-unavailable.error.js";

export type ParseSourceResult = Result<JobPost[], SourceUnavailableError | SourceBrokenError>;

export interface Source {
  readonly key: SourceKey;
  readonly name: string;
  parse(settings: FeedSettings): Promise<ParseSourceResult>;
}
