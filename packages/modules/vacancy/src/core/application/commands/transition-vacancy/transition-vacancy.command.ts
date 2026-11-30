import { Command } from "@nestjs/cqrs";
import type { Result } from "@job-manager/common";
import type { UserId } from "@job-manager/contracts/auth";
import type { VacancyId, VacancyTransition } from "@job-manager/contracts/vacancy";
import type { InvalidVacancyTransitionError } from "../../../domain/errors/invalid-vacancy-transition.error.js";
import type { VacancyNotFoundError } from "../../../domain/errors/vacancy-not-found.error.js";

export class TransitionVacancyCommand extends Command<
  Result<void, VacancyNotFoundError | InvalidVacancyTransitionError>
> {
  constructor(
    readonly ownerId: UserId,
    readonly vacancyId: VacancyId,
    readonly transition: VacancyTransition,
  ) {
    super();
  }
}
