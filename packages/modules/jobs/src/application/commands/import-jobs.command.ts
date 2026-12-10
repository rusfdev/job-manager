import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { Actor, FeedId } from "@job-manager/kernel";
import { FeedRepository } from "../../domain/feed/feed.repository.js";
import { Job } from "../../domain/job/job.aggregate.js";
import { JobRepository } from "../../domain/job/job.repository.js";
import { FeedInactiveError } from "../errors/feed-inactive.error.js";
import { FeedNotFoundError } from "../errors/feed-not-found.error.js";
import { FeedSourceUnsupportedError } from "../errors/feed-source-unsupported.error.js";
import type { SourceBrokenError } from "../errors/source-broken.error.js";
import type { SourceUnavailableError } from "../errors/source-unavailable.error.js";
import { SourceRegistry } from "../source.registry.js";

export type ImportJobsCommandParams = {
  actor: Actor;
  feedId: FeedId;
};

export type ImportJobsCommandResult = Result<
  { created: number; skipped: number },
  | FeedNotFoundError
  | FeedInactiveError
  | FeedSourceUnsupportedError
  | SourceUnavailableError
  | SourceBrokenError
>;

@Injectable()
export class ImportJobsCommand implements Command<
  ImportJobsCommandParams,
  ImportJobsCommandResult
> {
  constructor(
    private readonly feedRepository: FeedRepository,
    private readonly jobRepository: JobRepository,
    private readonly sourceRegistry: SourceRegistry,
  ) {}

  async execute({ actor, feedId }: ImportJobsCommandParams): Promise<ImportJobsCommandResult> {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed || !feed.isOwnedBy(actor.id)) return err(new FeedNotFoundError());
    if (!feed.active) return err(new FeedInactiveError());

    const source = this.sourceRegistry.get(feed.sourceKey);
    if (!source) return err(new FeedSourceUnsupportedError());

    const posts = await source.parse(feed.settings);
    if (!posts.isOk) return posts;

    const jobs = posts.value.map((post) => Job.create({ ownerId: actor.id, post }));
    const created = await this.jobRepository.insertMany(jobs);

    return ok({ created, skipped: jobs.length - created });
  }
}
