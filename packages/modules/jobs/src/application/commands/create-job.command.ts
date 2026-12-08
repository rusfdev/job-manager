import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result, UniqueConstraintError } from "@job-manager/common";
import type { UserId, JobId } from "@job-manager/contracts";
import type { InvalidJobUrlError } from "../../domain/errors/invalid-job-url.error.js";
import { JobAlreadyExistsError } from "../../domain/errors/job-already-exists.error.js";
import { JobUrl } from "../../domain/job-url.js";
import { Job } from "../../domain/job.aggregate.js";
import { JobRepository } from "../../domain/job.repository.js";

export type CreateJobCommandParams = {
  ownerId: UserId;
  url: string;
  position: string;
  description: string;
};

export type CreateJobCommandResult = Result<JobId, InvalidJobUrlError | JobAlreadyExistsError>;

@Injectable()
export class CreateJobCommand implements Command<CreateJobCommandParams, CreateJobCommandResult> {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(params: CreateJobCommandParams): Promise<CreateJobCommandResult> {
    const jobUrl = JobUrl.create(params.url);
    if (!jobUrl.isOk) return err(jobUrl.error);

    const job = Job.create({
      ownerId: params.ownerId,
      url: jobUrl.value,
      position: params.position,
      description: params.description,
    });

    try {
      await this.jobRepository.save(job);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new JobAlreadyExistsError());
      }
      throw e;
    }

    return ok(job.id);
  }
}
