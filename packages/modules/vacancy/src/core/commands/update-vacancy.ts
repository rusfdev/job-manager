import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type {
  UserId,
  Vacancy,
  VacancyDescription,
  VacancyId,
  VacancyPosition,
} from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import {
  type InvalidVacancyDescriptionError,
  sanitizeDescription,
  VacancyNotFoundError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";

export type UpdateVacancyCommand = {
  ownerId: UserId;
  vacancyId: VacancyId;
  position?: VacancyPosition | undefined;
  description?: VacancyDescription | undefined;
};

export type UpdateVacancyResult = Result<
  Vacancy,
  InvalidVacancyDescriptionError | VacancyNotFoundError
>;

@Injectable()
export class UpdateVacancyHandler implements CommandHandler<
  UpdateVacancyCommand,
  UpdateVacancyResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute(cmd: UpdateVacancyCommand): Promise<UpdateVacancyResult> {
    const sanitized =
      cmd.description === undefined ? undefined : sanitizeDescription(cmd.description);
    if (sanitized && !sanitized.isOk) return sanitized;

    const [row] = await this.db
      .update(vacancies)
      .set({
        position: cmd.position,
        description: sanitized?.value,
      })
      .where(and(eq(vacancies.id, cmd.vacancyId), eq(vacancies.ownerId, cmd.ownerId)))
      .returning();

    return row ? ok(toVacancy(row)) : err(new VacancyNotFoundError(cmd.vacancyId));
  }
}
