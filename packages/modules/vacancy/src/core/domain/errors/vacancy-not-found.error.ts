import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@repo/common";

export class VacancyNotFoundError extends DomainError {
  readonly kind = DomainErrorKind.NOT_FOUND;
  readonly code = "VACANCY_NOT_FOUND";

  constructor(options?: DomainErrorOptions) {
    super("Vacancy not found", options);
  }
}
