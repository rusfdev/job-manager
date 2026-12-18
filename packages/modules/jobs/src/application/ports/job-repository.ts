import type { JobId, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import type { Job } from "../../domain/job.js";

export const JOB_REPOSITORY = Symbol("JobRepository");

export interface JobRepository {
  findById(id: JobId): Promise<Job | null>;
  existsByOwnerAndUrl(ownerId: UserId, url: JobUrl): Promise<boolean>;
  insertMany(jobs: readonly Job[]): Promise<number>;
  save(job: Job): Promise<void>;
}
