import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/utils";
import { type Actor, JobIdSchema, type JobId } from "@job-manager/kernel";
import {
  CreateJobDtoSchema,
  type CreateJobDto,
  TransitionJobDtoSchema,
  type TransitionJobDto,
  type JobCreatedDto,
  type JobDto,
} from "@job-manager/contracts";
import { CreateJobCommand } from "../../application/commands/create-job.command.js";
import { TransitionJobCommand } from "../../application/commands/transition-job.command.js";
import { GetJobListQuery } from "../../application/queries/get-job-list.query.js";

@Controller("jobs")
export class JobController {
  constructor(
    private readonly createJobCommand: CreateJobCommand,
    private readonly transitionJobCommand: TransitionJobCommand,
    private readonly getJobListQuery: GetJobListQuery,
  ) {}

  @Get()
  list(@CurrentUser() actor: Actor): Promise<JobDto[]> {
    return this.getJobListQuery.execute({ ownerId: actor.id });
  }

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateJobDtoSchema }) { url, position, description }: CreateJobDto,
  ): Promise<JobCreatedDto> {
    const result = await this.createJobCommand.execute({
      actor,
      url,
      position,
      description,
    });
    return { id: unwrap(result) };
  }

  @Post(":id/transitions")
  @HttpCode(HttpStatus.NO_CONTENT)
  async transition(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: JobIdSchema }) id: JobId,
    @Body({ schema: TransitionJobDtoSchema }) { transition }: TransitionJobDto,
  ): Promise<void> {
    const result = await this.transitionJobCommand.execute({
      actor,
      jobId: id,
      transition,
    });
    unwrap(result);
  }
}
