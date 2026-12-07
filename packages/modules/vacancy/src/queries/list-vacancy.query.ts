import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { desc, eq } from "drizzle-orm";
import type { QueryHandler } from "@job-manager/common";
import type { UserId, VacancyDto } from "@job-manager/contracts";
import { type Database, vacancies } from "@job-manager/database";

export type ListVacancyQueryParams = {
  ownerId: UserId;
};

export type ListVacancyQueryResult = VacancyDto[];

@Injectable()
export class ListVacancyQuery implements QueryHandler<
  ListVacancyQueryParams,
  ListVacancyQueryResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId }: ListVacancyQueryParams): Promise<ListVacancyQueryResult> {
    const records = await this.db
      .select()
      .from(vacancies)
      .where(eq(vacancies.ownerId, ownerId))
      .orderBy(desc(vacancies.createdAt), desc(vacancies.id));

    return records.map((record) => ({
      id: record.id,
      url: record.url,
      status: record.status,
      position: record.position,
      description: record.description,
    }));
  }
}
