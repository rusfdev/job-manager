import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { isEmpty } from "lodash-es";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type {
  UserId,
  Vacancy,
  VacancyDescription,
  VacancyId,
  VacancyPosition,
} from "@job-manager/contract";
import { type Database, type InsertVacancy, transaction, vacancies } from "@job-manager/database";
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
    return await transaction(this.db, async (tx) => {
      const [vacancy] = await tx
        .select()
        .from(vacancies)
        .where(and(eq(vacancies.id, cmd.vacancyId), eq(vacancies.ownerId, cmd.ownerId)))
        .for("update");
      if (!vacancy) return err(new VacancyNotFoundError(cmd.vacancyId));

      const update = this.buildUpdate(cmd);
      if (!update.isOk) return update;
      if (isEmpty(update.value)) return ok(toVacancy(vacancy));

      const [updatedVacancy] = await tx
        .update(vacancies)
        .set(update.value)
        .where(eq(vacancies.id, vacancy.id))
        .returning();

      return updatedVacancy
        ? ok(toVacancy(updatedVacancy))
        : err(new VacancyNotFoundError(cmd.vacancyId));
    });
  }

  private buildUpdate(
    update: Pick<UpdateVacancyCommand, "position" | "description">,
  ): Result<Partial<InsertVacancy>, InvalidVacancyDescriptionError> {
    const result: Partial<InsertVacancy> = {};

    if (update.position !== undefined) {
      result.position = update.position;
    }

    if (update.description !== undefined) {
      const description = sanitizeDescription(update.description);
      if (!description.isOk) return description;
      result.description = description.value;
    }

    return ok(result);
  }
}
