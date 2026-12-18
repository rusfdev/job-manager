import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { desc, eq } from "drizzle-orm";
import type { QueryHandler } from "@job-manager/common";
import type { JobDto } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { type Database, jobs } from "@job-manager/database";

export type GetJobListQuery = {
  ownerId: UserId;
};

export type GetJobListResult = JobDto[];

@Injectable()
export class GetJobListHandler implements QueryHandler<GetJobListQuery, GetJobListResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId }: GetJobListQuery): Promise<GetJobListResult> {
    const records = await this.db
      .select()
      .from(jobs)
      .where(eq(jobs.ownerId, ownerId))
      .orderBy(desc(jobs.createdAt), desc(jobs.id));

    return records.map((record): JobDto => ({
      id: record.id,
      url: record.url,
      status: record.status,
      position: record.position,
      description: record.description,
    }));
  }
}
