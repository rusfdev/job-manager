import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@job-manager/common";
import type { VacancyStatus, VacancyTransition } from "@job-manager/contracts/vacancy";

export class InvalidVacancyTransitionError extends DomainError {
  readonly kind = DomainErrorKind.CONFLICT;
  readonly code = "INVALID_VACANCY_TRANSITION";

  constructor(transition: VacancyTransition, status: VacancyStatus, options?: DomainErrorOptions) {
    super(`Cannot ${transition} a vacancy in status: ${status}`, options);
  }
}
