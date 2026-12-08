import { Module } from "@nestjs/common";
import { CreateJobCommand } from "./application/commands/create-job.command.js";
import { TransitionJobCommand } from "./application/commands/transition-job.command.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { JobRepository } from "./domain/job.repository.js";
import { DrizzleJobRepository } from "./infrastructure/drizzle-job.repository.js";

@Module({
  providers: [
    CreateJobCommand,
    TransitionJobCommand,
    GetJobListQuery,
    {
      provide: JobRepository,
      useClass: DrizzleJobRepository,
    },
  ],
  exports: [CreateJobCommand, TransitionJobCommand, GetJobListQuery],
})
export class JobsModule {}
