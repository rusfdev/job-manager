import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, Vacancy, VacancyId, VacancyTransition } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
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

  execute({
    ownerId,
    vacancyId,
    transition,
  }: TransitionVacancyCommand): Promise<TransitionVacancyResult> {
    return this.db.transaction(async (tx): Promise<TransitionVacancyResult> => {
      const [row] = await tx
        .select()
        .from(vacancies)
        .where(and(eq(vacancies.id, vacancyId), eq(vacancies.ownerId, ownerId)))
        .for("update");
      if (!row) return err(new VacancyNotFoundError(vacancyId));

      const status = transitionStatus(row.status, transition);
      if (!status.isOk) return status;

      const [updated] = await tx
        .update(vacancies)
        .set({ status: status.value })
        .where(eq(vacancies.id, row.id))
        .returning();

      return updated ? ok(toVacancy(updated)) : err(new VacancyNotFoundError(vacancyId));
    });
  }
}
