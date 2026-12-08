import type { JobId } from "@job-manager/contracts";
import type { Job } from "./job.aggregate.js";

export abstract class JobRepository {
  abstract findById(id: JobId): Promise<Job | null>;
  abstract save(job: Job): Promise<void>;
}
