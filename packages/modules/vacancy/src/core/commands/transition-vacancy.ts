import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, Vacancy, VacancyId, VacancyTransition } from "@job-manager/contract";
import { type Database, transaction, vacancies } from "@job-manager/database";
import {
  type InvalidVacancyTransitionError,
  transitionStatus,
  VacancyNotFoundError,
} from "../domain/vacancy.js";
import { toVacancy } from "../mappers/vacancy-mapper.js";

export type TransitionVacancyCommand = {
  ownerId: UserId;
  vacancyId: VacancyId;
  transition: VacancyTransition;
};

export type TransitionVacancyResult = Result<
  Vacancy,
  VacancyNotFoundError | InvalidVacancyTransitionError
>;

@Injectable()
export class TransitionVacancyHandler implements CommandHandler<
  TransitionVacancyCommand,
  TransitionVacancyResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute(cmd: TransitionVacancyCommand): Promise<TransitionVacancyResult> {
    return await transaction(this.db, async (tx) => {
      const [vacancy] = await tx
        .select()
        .from(vacancies)
        .where(and(eq(vacancies.id, cmd.vacancyId), eq(vacancies.ownerId, cmd.ownerId)))
        .for("update");
      if (!vacancy) return err(new VacancyNotFoundError(cmd.vacancyId));

      const status = transitionStatus(vacancy.status, cmd.transition);
      if (!status.isOk) return status;

      const [updatedVacancy] = await tx
        .update(vacancies)
        .set({ status: status.value })
        .where(eq(vacancies.id, vacancy.id))
        .returning();

      return updatedVacancy
        ? ok(toVacancy(updatedVacancy))
        : err(new VacancyNotFoundError(cmd.vacancyId));
    });
  }
}
