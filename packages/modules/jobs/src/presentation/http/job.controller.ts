import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/common";
import { type Principal, JobId } from "@job-manager/kernel";
import {
  CreateJobDto,
  TransitionJobDto,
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
  list(@CurrentUser() principal: Principal): Promise<JobDto[]> {
    return this.getJobListQuery.execute({ ownerId: principal.id });
  }

  @Post()
  async create(
    @CurrentUser() principal: Principal,
    @Body({ schema: CreateJobDto }) { url, position, description }: CreateJobDto,
  ): Promise<JobCreatedDto> {
    const result = await this.createJobCommand.execute({
      ownerId: principal.id,
      url,
      position,
      description,
    });
    return { id: unwrap(result) };
  }

  @Post(":id/transitions")
  @HttpCode(HttpStatus.NO_CONTENT)
  async transition(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: JobId }) id: JobId,
    @Body({ schema: TransitionJobDto }) { transition }: TransitionJobDto,
  ): Promise<void> {
    const result = await this.transitionJobCommand.execute({
      ownerId: principal.id,
      jobId: id,
      transition,
    });
    unwrap(result);
  }
}
