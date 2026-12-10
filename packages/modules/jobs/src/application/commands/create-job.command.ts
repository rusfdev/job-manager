import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/utils";
import { type Command, type Actor, type JobId, UniqueConstraintError } from "@job-manager/kernel";
import type { InvalidJobPostError } from "../../domain/job/errors/invalid-job-post.error.js";
import type { InvalidJobUrlError } from "../../domain/job/errors/invalid-job-url.error.js";
import { JobPost } from "../../domain/job/job-post.js";
import { JobUrl } from "../../domain/job/job-url.js";
import { Job } from "../../domain/job/job.aggregate.js";
import { JobRepository } from "../../domain/job/job.repository.js";
import { JobAlreadyExistsError } from "../errors/job-already-exists.error.js";

export type CreateJobCommandParams = {
  actor: Actor;
  url: string;
  position: string;
  description: string;
};

export type CreateJobCommandResult = Result<
  JobId,
  InvalidJobUrlError | InvalidJobPostError | JobAlreadyExistsError
>;

@Injectable()
export class CreateJobCommand implements Command<CreateJobCommandParams, CreateJobCommandResult> {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(params: CreateJobCommandParams): Promise<CreateJobCommandResult> {
    const url = JobUrl.create(params.url);
    if (!url.isOk) return url;

    const post = JobPost.create({
      url: url.value,
      position: params.position,
      description: params.description,
    });
    if (!post.isOk) return post;

    const job = Job.create({ ownerId: params.actor.id, post: post.value });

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
