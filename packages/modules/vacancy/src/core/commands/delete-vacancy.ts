import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, VacancyId } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import { VacancyNotFoundError } from "../domain/vacancy.js";

export type DeleteVacancyCommand = {
  ownerId: UserId;
  vacancyId: VacancyId;
};

export type DeleteVacancyResult = Result<void, VacancyNotFoundError>;

@Injectable()
export class DeleteVacancyHandler implements CommandHandler<
  DeleteVacancyCommand,
  DeleteVacancyResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId, vacancyId }: DeleteVacancyCommand): Promise<DeleteVacancyResult> {
    const [deleted] = await this.db
      .delete(vacancies)
      .where(and(eq(vacancies.id, vacancyId), eq(vacancies.ownerId, ownerId)))
      .returning({ id: vacancies.id });

    return deleted ? ok() : err(new VacancyNotFoundError(vacancyId));
  }
}
