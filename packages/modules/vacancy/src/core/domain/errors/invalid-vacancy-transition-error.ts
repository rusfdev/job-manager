import { BaseError } from "@job-manager/common";
import type { VacancyStatus, VacancyTransition } from "@job-manager/contract";

export class InvalidVacancyTransitionError extends BaseError {
  readonly code = "INVALID_VACANCY_TRANSITION";

  constructor(transition: VacancyTransition, status: VacancyStatus, options?: ErrorOptions) {
    super(`Cannot ${transition} a vacancy in status: ${status}`, options);
  }
}
