import type { JobId, JobUrl, UserId } from "@job-manager/kernel";
import type { Job } from "./job.aggregate.js";

export abstract class JobRepository {
  abstract findById(id: JobId): Promise<Job | null>;
  abstract existsByOwnerAndUrl(ownerId: UserId, url: JobUrl): Promise<boolean>;
  abstract insertMany(jobs: readonly Job[]): Promise<number>;
  abstract save(job: Job): Promise<void>;
}
