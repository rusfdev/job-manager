import { Module, type Provider } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import type { Database } from "@job-manager/database";
import { CreateFeedCommand } from "./application/commands/create-feed.command.js";
import { CreateJobCommand } from "./application/commands/create-job.command.js";
import { TransitionJobCommand } from "./application/commands/transition-job.command.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { SourceRegistry } from "./application/source-registry.js";
import { FEED_REPOSITORY, type FeedRepository } from "./domain/feed/feed.repository.js";
import { JOB_REPOSITORY, type JobRepository } from "./domain/job/job.repository.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed.repository.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job.repository.js";
import { SourcesModule } from "./infrastructure/sources/sources.module.js";

const COMMANDS: Provider[] = [
  {
    provide: CreateFeedCommand,
    useFactory: (feeds: FeedRepository, sources: SourceRegistry) =>
      new CreateFeedCommand(feeds, sources),
    inject: [FEED_REPOSITORY, SourceRegistry],
  },
  {
    provide: CreateJobCommand,
    useFactory: (jobRepository: JobRepository) => new CreateJobCommand(jobRepository),
    inject: [JOB_REPOSITORY],
  },
  {
    provide: TransitionJobCommand,
    useFactory: (jobRepository: JobRepository) => new TransitionJobCommand(jobRepository),
    inject: [JOB_REPOSITORY],
  },
];

const QUERIES: Provider[] = [
  {
    provide: GetJobListQuery,
    useFactory: (db: Database) => new GetJobListQuery(db),
    inject: [getDrizzleToken()],
  },
];

@Module({
  imports: [SourcesModule],
  providers: [
    ...COMMANDS,
    ...QUERIES,
    {
      provide: FEED_REPOSITORY,
      useClass: DrizzleFeedRepository,
    },
    {
      provide: JOB_REPOSITORY,
      useClass: DrizzleJobRepository,
    },
  ],
  exports: [...COMMANDS, ...QUERIES],
})
export class JobsModule {}
