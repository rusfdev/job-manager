import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@repo/common";
import type { VacancyStatus, VacancyTransition } from "@repo/contracts/vacancy";

export class InvalidVacancyTransitionError extends DomainError {
  readonly kind = DomainErrorKind.CONFLICT;
  readonly code = "INVALID_VACANCY_TRANSITION";

  constructor(transition: VacancyTransition, status: VacancyStatus, options?: DomainErrorOptions) {
    super(`Cannot ${transition} a vacancy in status: ${status}`, options);
  }
}
