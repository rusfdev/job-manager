import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { generateId } from "@job-manager/lib/id";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type {
  UserId,
  Vacancy,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import {
  INITIAL_STATUS,
  type InvalidVacancyDescriptionError,
  sanitizeDescription,
  VacancyAlreadyExistsError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";

export type CreateVacancyCommand = {
  ownerId: UserId;
  url: VacancyUrl;
  position: VacancyPosition;
  description: VacancyDescription;
};

export type CreateVacancyResult = Result<
  Vacancy,
  InvalidVacancyDescriptionError | VacancyAlreadyExistsError
>;

@Injectable()
export class CreateVacancyHandler implements CommandHandler<
  CreateVacancyCommand,
  CreateVacancyResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute(cmd: CreateVacancyCommand): Promise<CreateVacancyResult> {
    const sanitized = sanitizeDescription(cmd.description);
    if (!sanitized.isOk) return sanitized;

    const [row] = await this.db
      .insert(vacancies)
      .values({
        id: generateId(),
        ownerId: cmd.ownerId,
        url: cmd.url,
        position: cmd.position,
        description: sanitized.value,
        status: INITIAL_STATUS,
      })
      .onConflictDoNothing({
        target: [vacancies.ownerId, vacancies.url],
      })
      .returning();

    return row ? ok(toVacancy(row)) : err(new VacancyAlreadyExistsError(cmd.url));
  }
}
