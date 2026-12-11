import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/utils";
import {
  type Command,
  type Actor,
  type JobDescription,
  type JobId,
  type JobPosition,
  type JobUrl,
  UniqueConstraintError,
} from "@job-manager/kernel";
import type { InvalidJobPostError } from "../../domain/job/errors/invalid-job-post.error.js";
import { JobPost } from "../../domain/job/job-post.js";
import { Job } from "../../domain/job/job.aggregate.js";
import { JobRepository } from "../../domain/job/job.repository.js";
import { JobAlreadyExistsError } from "../errors/job-already-exists.error.js";

export type CreateJobCommandParams = {
  actor: Actor;
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export type CreateJobCommandResult = Result<JobId, InvalidJobPostError | JobAlreadyExistsError>;

@Injectable()
export class CreateJobCommand implements Command<CreateJobCommandParams, CreateJobCommandResult> {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(params: CreateJobCommandParams): Promise<CreateJobCommandResult> {
    const exists = await this.jobRepository.existsByOwnerAndUrl(params.actor.id, params.url);
    if (exists) return err(new JobAlreadyExistsError());

    const post = JobPost.create({
      url: params.url,
      position: params.position,
      description: params.description,
    });

    if (!post.isOk) return post;

    const job = Job.create({
      ownerId: params.actor.id,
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
