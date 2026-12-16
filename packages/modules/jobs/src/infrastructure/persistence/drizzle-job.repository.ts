import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import {
  AggregateVersion,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/common";
import type { JobId, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import {
  type Database,
  type InsertJob,
  type SelectJob,
  jobs,
  isUniqueConstraintError,
} from "@job-manager/database";
import { JobPost } from "../../domain/job/job-post.js";
import { Job } from "../../domain/job/job.aggregate.js";
import type { JobRepository } from "../../domain/job/job.repository.js";

@Injectable()
export class DrizzleJobRepository implements JobRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: JobId): Promise<Job | null> {
    const [row] = await this.db.select().from(jobs).where(eq(jobs.id, id));
    return row ? this.toDomain(row) : null;
  }

  async existsByOwnerAndUrl(ownerId: UserId, url: JobUrl): Promise<boolean> {
    const [row] = await this.db
      .select()
      .from(jobs)
      .where(and(eq(jobs.ownerId, ownerId), eq(jobs.url, url)));
    return row !== undefined;
  }

  async insertMany(newJobs: readonly Job[]): Promise<number> {
    if (newJobs.length === 0) return 0;

    const inserted = await this.db
      .insert(jobs)
      .values(newJobs.map((job) => this.toInsert(job)))
      .onConflictDoNothing({ target: [jobs.ownerId, jobs.url] })
      .returning({ id: jobs.id });

    return inserted.length;
  }

  async save(job: Job): Promise<void> {
    try {
      if (job.isNew) {
        await this.insert(job);
      } else {
        await this.update(job);
      }
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new UniqueConstraintError({ cause: error });
      }
      throw error;
    }
  }

  private async insert(job: Job): Promise<void> {
    await this.db.insert(jobs).values(this.toInsert(job));
  }

  private async update(job: Job): Promise<void> {
    const [updated] = await this.db
      .update(jobs)
      .set({
        url: job.post.url,
        position: job.post.position,
        description: job.post.description,
        status: job.status,
        version: AggregateVersion.decode(job.version + 1),
      })
      .where(and(eq(jobs.id, job.id), eq(jobs.version, job.version)))
      .returning({ version: jobs.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toInsert(job: Job): InsertJob {
    return {
      id: job.id,
      ownerId: job.ownerId,
      url: job.post.url,
      position: job.post.position,
      description: job.post.description,
      status: job.status,
      version: AggregateVersion.decode(1),
    };
  }

  private toDomain(row: SelectJob): Job {
    return Job.restore({
      id: row.id,
      ownerId: row.ownerId,
      post: JobPost.restore({
        url: row.url,
        position: row.position,
        description: row.description,
      }),
      status: row.status,
      version: row.version,
    });
  }
}
