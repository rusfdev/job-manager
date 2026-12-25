import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { QueryHandler } from "@job-manager/common";
import type { UserId, Vacancy, VacancyId } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { toVacancyResponse } from "../mappers/vacancy-mapper.js";

export type GetVacancyQuery = {
  ownerId: UserId;
  vacancyId: VacancyId;
};

export type GetVacancyResult = Result<Vacancy, VacancyNotFoundError>;

@Injectable()
export class GetVacancyHandler implements QueryHandler<GetVacancyQuery, GetVacancyResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId, vacancyId }: GetVacancyQuery): Promise<GetVacancyResult> {
    const [row] = await this.db
      .select()
      .from(vacancies)
      .where(and(eq(vacancies.id, vacancyId), eq(vacancies.ownerId, ownerId)));

    return row ? ok(toVacancyResponse(row)) : err(new VacancyNotFoundError(vacancyId));
  }
}
