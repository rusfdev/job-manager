import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError, unwrap } from "@job-manager/common";
import type { JobId } from "@job-manager/contracts";
import {
  type Database,
  type SelectJob,
  jobs,
  isUniqueConstraintError,
} from "@job-manager/database";
import { JobUrl } from "../domain/job-url.js";
import { Job } from "../domain/job.aggregate.js";
import { JobRepository } from "../domain/job.repository.js";

@Injectable()
export class DrizzleJobRepository implements JobRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: JobId): Promise<Job | null> {
    const [row] = await this.db.select().from(jobs).where(eq(jobs.id, id));
    return row ? this.toDomain(row) : null;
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
    await this.db.insert(jobs).values({
      id: job.id,
      ownerId: job.ownerId,
      url: job.url.value,
      position: job.position,
      description: job.description,
      status: job.status,
      version: 1,
    });
  }

  private async update(job: Job): Promise<void> {
    const [updated] = await this.db
      .update(jobs)
      .set({
        url: job.url.value,
        position: job.position,
        description: job.description,
        status: job.status,
        version: job.version + 1,
      })
      .where(and(eq(jobs.id, job.id), eq(jobs.version, job.version)))
      .returning({ version: jobs.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toDomain(row: SelectJob): Job {
    return Job.restore({
      id: row.id,
      ownerId: row.ownerId,
      url: unwrap(JobUrl.create(row.url)),
      position: row.position,
      description: row.description,
      status: row.status,
      version: row.version,
    });
  }
}
