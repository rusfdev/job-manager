import { Module } from "@nestjs/common";
import { CreateJobHandler } from "./application/commands/create-job.js";
import { ImportJobsHandler } from "./application/commands/import-jobs.js";
import { TransitionJobHandler } from "./application/commands/transition-job.js";
import { JOB_REPOSITORY } from "./application/ports/job-repository.js";
import { GetJobListHandler } from "./application/queries/get-job-list.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job-repository.js";

const HANDLERS = [CreateJobHandler, TransitionJobHandler, ImportJobsHandler, GetJobListHandler];

@Module({
  providers: [{ provide: JOB_REPOSITORY, useClass: DrizzleJobRepository }, ...HANDLERS],
  exports: HANDLERS,
})
export class JobsModule {}
