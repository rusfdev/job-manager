import { Inject, Injectable } from "@nestjs/common";
import type { CommandHandler } from "@job-manager/common";
import type { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { JobPost } from "../../domain/job-post.js";
import { Job } from "../../domain/job.js";
import { JOB_REPOSITORY, type JobRepository } from "../ports/job-repository.js";

export type ImportJobPost = {
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export type ImportJobsCommand = {
  ownerId: UserId;
  posts: readonly ImportJobPost[];
};

export type ImportJobsResult = {
  created: number;
  duplicates: number;
  rejected: number;
};

@Injectable()
export class ImportJobsHandler implements CommandHandler<ImportJobsCommand, ImportJobsResult> {
  constructor(@Inject(JOB_REPOSITORY) private readonly jobRepository: JobRepository) {}

  async execute({ ownerId, posts }: ImportJobsCommand): Promise<ImportJobsResult> {
    const jobs: Job[] = [];

    for (const props of posts) {
      const post = JobPost.create(props);
      if (post.isOk) jobs.push(Job.create({ ownerId, post: post.value }));
    }

    const created = await this.jobRepository.insertMany(jobs);

    return {
      created,
      duplicates: jobs.length - created,
      rejected: posts.length - jobs.length,
    };
  }
}
