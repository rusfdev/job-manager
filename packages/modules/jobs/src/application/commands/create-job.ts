import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { JobDescription, JobId, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { InvalidJobPostError } from "../../domain/errors/invalid-job-post-error.js";
import { JobPost } from "../../domain/job-post.js";
import { Job } from "../../domain/job.js";
import { JobAlreadyExistsError } from "../errors/job-already-exists-error.js";
import { JOB_REPOSITORY, type JobRepository } from "../ports/job-repository.js";

export type CreateJobCommand = {
  actor: Actor;
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export type CreateJobResult = Result<JobId, InvalidJobPostError | JobAlreadyExistsError>;

@Injectable()
export class CreateJobHandler implements CommandHandler<CreateJobCommand, CreateJobResult> {
  constructor(@Inject(JOB_REPOSITORY) private readonly jobRepository: JobRepository) {}

  async execute(cmd: CreateJobCommand): Promise<CreateJobResult> {
    const exists = await this.jobRepository.existsByOwnerAndUrl(cmd.actor.id, cmd.url);
    if (exists) return err(new JobAlreadyExistsError());

    const post = JobPost.create({
      url: cmd.url,
      position: cmd.position,
      description: cmd.description,
    });

    if (!post.isOk) return post;

    const job = Job.create({
      ownerId: cmd.actor.id,
      post: post.value,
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
