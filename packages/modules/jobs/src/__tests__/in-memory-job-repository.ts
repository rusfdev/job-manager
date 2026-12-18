import type { JobId, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import type { JobRepository } from "../application/ports/job-repository.js";
import type { Job } from "../domain/job.js";

export class InMemoryJobRepository implements JobRepository {
  readonly #rows = new Map<JobId, Job>();

  get jobs(): Job[] {
    return [...this.#rows.values()];
  }

  findById(id: JobId): Promise<Job | null> {
    return Promise.resolve(this.#rows.get(id) ?? null);
  }

  existsByOwnerAndUrl(ownerId: UserId, url: JobUrl): Promise<boolean> {
    return Promise.resolve(this.#has(ownerId, url));
  }

  insertMany(jobs: readonly Job[]): Promise<number> {
    const inserted = jobs.filter((job) => {
      if (this.#has(job.ownerId, job.post.url)) return false;
      this.#rows.set(job.id, job);
      return true;
    });
    return Promise.resolve(inserted.length);
  }

  save(job: Job): Promise<void> {
    this.#rows.set(job.id, job);
    return Promise.resolve();
  }

  #has(ownerId: UserId, url: JobUrl): boolean {
    return this.jobs.some((job) => job.ownerId === ownerId && job.post.url === url);
  }
}
