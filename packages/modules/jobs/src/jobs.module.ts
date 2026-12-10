import { Module, type Provider } from "@nestjs/common";
import { CreateFeedCommand } from "./application/commands/create-feed.command.js";
import { CreateJobCommand } from "./application/commands/create-job.command.js";
import { TransitionJobCommand } from "./application/commands/transition-job.command.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { SourceRegistry } from "./application/source.registry.js";
import { FeedRepository } from "./domain/feed/feed.repository.js";
import { JobRepository } from "./domain/job/job.repository.js";
import { DrizzleFeedRepository } from "./infrastructure/persistence/drizzle-feed.repository.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job.repository.js";
import { DjinniSource } from "./infrastructure/sources/djinni/djinni.source.js";

const COMMANDS: Provider[] = [CreateJobCommand, TransitionJobCommand, CreateFeedCommand];

const QUERIES: Provider[] = [GetJobListQuery];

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
