import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, desc, eq, lt } from "drizzle-orm";
import { type QueryHandler, toPage } from "@job-manager/common";
import {
  DEFAULT_PAGINATION_LIMIT,
  type PaginationLimit,
  type UserId,
  type VacancyId,
  VacancyList,
  type VacancyStatus,
} from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { toVacancyResponse } from "../mappers/vacancy-mapper.js";

export type GetVacancyListQuery = {
  ownerId: UserId;
  cursor?: VacancyId | undefined;
  limit?: PaginationLimit | undefined;
  status?: VacancyStatus | undefined;
};

@Injectable()
export class GetVacancyListHandler implements QueryHandler<GetVacancyListQuery, VacancyList> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({
    ownerId,
    cursor,
    limit = DEFAULT_PAGINATION_LIMIT,
    status,
  }: GetVacancyListQuery): Promise<VacancyList> {
    const rows = await this.db
      .select()
      .from(vacancies)
      .where(
        and(
          eq(vacancies.ownerId, ownerId),
          status ? eq(vacancies.status, status) : undefined,
          cursor ? lt(vacancies.id, cursor) : undefined,
        ),
      )
      .orderBy(desc(vacancies.id))
      .limit(limit + 1);

    const page = toPage(
      rows.map((row) => toVacancyResponse(row)),
      limit,
      (vacancy) => vacancy.id,
    );

    return VacancyList.decode(page);
  }
}
