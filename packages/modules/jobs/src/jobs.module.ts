import { Module, type Provider } from "@nestjs/common";
import { ActivateFeedCommand } from "./application/commands/activate-feed.command.js";
import { CreateFeedCommand } from "./application/commands/create-feed.command.js";
import { CreateJobCommand } from "./application/commands/create-job.command.js";
import { DeactivateFeedCommand } from "./application/commands/deactivate-feed.command.js";
import { DeleteFeedCommand } from "./application/commands/delete-feed.command.js";
import { ImportJobsCommand } from "./application/commands/import-jobs.command.js";
import { TransitionJobCommand } from "./application/commands/transition-job.command.js";
import { UpdateFeedCommand } from "./application/commands/update-feed.command.js";
import { GetFeedListQuery } from "./application/queries/get-feed-list.query.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { SourceRegistry } from "./application/source.registry.js";
import { FeedRepository } from "./domain/feed/feed.repository.js";
import { JobRepository } from "./domain/job/job.repository.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed.repository.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job.repository.js";
import { DjinniSource } from "./infrastructure/sources/djinni/djinni.source.js";

const COMMANDS: Provider[] = [
  CreateJobCommand,
  TransitionJobCommand,
  CreateFeedCommand,
  UpdateFeedCommand,
  DeleteFeedCommand,
  ActivateFeedCommand,
  DeactivateFeedCommand,
  ImportJobsCommand,
];

const QUERIES: Provider[] = [GetJobListQuery, GetFeedListQuery];

const SOURCES: Provider[] = [DjinniSource];

@Module({
  providers: [
    ...COMMANDS,
    ...QUERIES,
    ...SOURCES,
    SourceRegistry,
    { provide: JobRepository, useClass: DrizzleJobRepository },
    { provide: FeedRepository, useClass: DrizzleFeedRepository },
  ],
  exports: [...COMMANDS, ...QUERIES, SourceRegistry],
})
export class JobsModule {}
