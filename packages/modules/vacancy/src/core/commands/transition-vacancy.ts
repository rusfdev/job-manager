import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, VacancyId, VacancyTransition } from "@job-manager/contract";
import type { InvalidVacancyTransitionError } from "../domain/errors/invalid-vacancy-transition-error.js";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";

export type TransitionVacancyCommand = {
  ownerId: UserId;
  vacancyId: VacancyId;
  transition: VacancyTransition;
};

export type TransitionVacancyResult = Result<
  void,
  VacancyNotFoundError | InvalidVacancyTransitionError
>;

@Injectable()
export class TransitionVacancyHandler implements CommandHandler<
  TransitionVacancyCommand,
  TransitionVacancyResult
> {
  constructor(private readonly vacancies: VacancyRepository) {}

  async execute({
    ownerId,
    vacancyId,
    transition,
  }: TransitionVacancyCommand): Promise<TransitionVacancyResult> {
    const vacancy = await this.vacancies.findById(vacancyId);
    if (!vacancy || !vacancy.isOwnedBy(ownerId)) return err(new VacancyNotFoundError(vacancyId));

    const result = vacancy.transition(transition);
    if (!result.isOk) return result;

    await this.vacancies.save(vacancy);

    return ok();
  }
}
