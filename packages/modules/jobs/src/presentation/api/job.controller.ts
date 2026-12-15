import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import {
  CreateJobDto,
  type JobCreatedDto,
  type JobDto,
  JobId,
  TransitionJobDto,
} from "@job-manager/contracts/jobs";
import { CreateJobHandler } from "../../application/commands/create-job.js";
import { TransitionJobHandler } from "../../application/commands/transition-job.js";
import { GetJobListQuery } from "../../application/queries/get-job-list.query.js";

@Controller("jobs")
export class JobController {
  constructor(
    private readonly createJob: CreateJobHandler,
    private readonly transitionJob: TransitionJobHandler,
    private readonly getJobListQuery: GetJobListQuery,
  ) {}

  @Get()
  list(@CurrentUser() actor: Actor): Promise<JobDto[]> {
    return this.getJobListQuery.execute({ ownerId: actor.id });
  }

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateJobDto }) body: CreateJobDto,
  ): Promise<JobCreatedDto> {
    const result = await this.createJob.execute({ actor, ...body });
    return { id: unwrap(result) };
  }

  @Post(":id/transitions")
  @HttpCode(HttpStatus.NO_CONTENT)
  async transition(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: JobId }) id: JobId,
    @Body({ schema: TransitionJobDto }) { transition }: TransitionJobDto,
  ): Promise<void> {
    const result = await this.transitionJob.execute({
      actor,
      jobId: id,
      transition,
    });
    unwrap(result);
  }
}
