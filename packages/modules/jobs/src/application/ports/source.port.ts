import type { Result } from "@job-manager/utils";
import type { SourceKey, SourceSettingsOf } from "@job-manager/kernel";
import type { JobPost } from "../../domain/job/job-post.js";
import type { SourceFailedError } from "../errors/source-failed.error.js";

export type RejectedPost = {
  raw: unknown;
  reason: unknown;
};

export type CollectSourceResult = Result<
  { posts: JobPost[]; rejected: RejectedPost[] },
  SourceFailedError
>;

export interface Source<K extends SourceKey = SourceKey> {
  readonly key: K;
  readonly name: string;
  collect(settings: SourceSettingsOf<K>): Promise<CollectSourceResult>;
}
