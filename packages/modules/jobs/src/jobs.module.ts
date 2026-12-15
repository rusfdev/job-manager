import { Module, type Provider } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import type { Database } from "@job-manager/database";
import { CreateJobHandler } from "./application/commands/create-job.js";
import { TransitionJobHandler } from "./application/commands/transition-job.js";
import { GetJobListQuery } from "./application/queries/get-job-list.query.js";
import { JOB_REPOSITORY, type JobRepository } from "./domain/job/job.repository.js";
import { DrizzleJobRepository } from "./infrastructure/persistence/drizzle-job.repository.js";

const COMMANDS: Provider[] = [
  {
    provide: CreateJobHandler,
    useFactory: (jobRepository: JobRepository) => new CreateJobHandler(jobRepository),
    inject: [JOB_REPOSITORY],
  },
  {
    provide: TransitionJobHandler,
    useFactory: (jobRepository: JobRepository) => new TransitionJobHandler(jobRepository),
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
  providers: [
    ...COMMANDS,
    ...QUERIES,
    {
      provide: JOB_REPOSITORY,
      useClass: DrizzleJobRepository,
    },
  ],
  exports: [...COMMANDS, ...QUERIES],
})
export class JobsModule {}
