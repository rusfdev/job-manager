import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { err, ok, type Result, unwrap } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, Vacancy, VacancyId, VacancyTransition } from "@job-manager/contract";
import { type Database, vacancies } from "@job-manager/database";
import {
  InvalidVacancyTransitionError,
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
    try {
      const vacancy = await this.db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(vacancies)
          .where(and(eq(vacancies.id, cmd.vacancyId), eq(vacancies.ownerId, cmd.ownerId)))
          .for("update");
        if (!row) throw new VacancyNotFoundError(cmd.vacancyId);

        const status = unwrap(transitionStatus(row.status, cmd.transition));

        const [updated] = await tx
          .update(vacancies)
          .set({ status })
          .where(eq(vacancies.id, row.id))
          .returning();
        if (!updated) throw new VacancyNotFoundError(cmd.vacancyId);
        return toVacancy(updated);
      });
      return ok(vacancy);
    } catch (error) {
      if (error instanceof VacancyNotFoundError || error instanceof InvalidVacancyTransitionError) {
        return err(error);
      }
      throw error;
    }
  }
}
