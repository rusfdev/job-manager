import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { UserId, VacancyId, VacancyTransition } from "@job-manager/contracts";
import type { InvalidVacancyTransitionError } from "../domain/errors/invalid-vacancy-transition.error.js";
import { VacancyNotFoundError } from "../domain/errors/vacancy-not-found.error.js";
import { VacancyRepository } from "../domain/vacancy.repository.js";

export type TransitionVacancyCommandParams = {
  ownerId: UserId;
  vacancyId: VacancyId;
  transition: VacancyTransition;
};

export type TransitionVacancyCommandResult = Result<
  void,
  VacancyNotFoundError | InvalidVacancyTransitionError
>;

@Injectable()
export class TransitionVacancyCommand implements Command<
  TransitionVacancyCommandParams,
  TransitionVacancyCommandResult
> {
  constructor(private readonly vacancyRepository: VacancyRepository) {}

  async execute({
    ownerId,
    vacancyId,
    transition,
  }: TransitionVacancyCommandParams): Promise<TransitionVacancyCommandResult> {
    const vacancy = await this.vacancyRepository.findById(vacancyId);

    if (!vacancy || !vacancy.isOwnedBy(ownerId)) {
      return err(new VacancyNotFoundError());
    }

    const result = vacancy.transition(transition);
    if (!result.isOk) return err(result.error);

    await this.vacancyRepository.save(vacancy);

    return ok();
  }
}
