import { Module, type Provider } from "@nestjs/common";
import { CreateJobCommand } from "./application/commands/create-job.command.js";
import { TransitionJobCommand } from "./application/commands/transition-job.command.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { JobRepository } from "./domain/job/job.repository.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job.repository.js";
import { SourcesModule } from "./infrastructure/sources/sources.module.js";

const COMMANDS: Provider[] = [CreateJobCommand, TransitionJobCommand];

const QUERIES: Provider[] = [GetJobListQuery];

@Module({
  imports: [SourcesModule],
  providers: [...COMMANDS, ...QUERIES, { provide: JobRepository, useClass: DrizzleJobRepository }],
  exports: [...COMMANDS, ...QUERIES],
})
export class JobsModule {}
