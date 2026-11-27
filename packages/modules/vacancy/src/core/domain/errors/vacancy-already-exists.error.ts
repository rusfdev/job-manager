import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@repo/common";

export class VacancyAlreadyExistsError extends DomainError {
  readonly kind = DomainErrorKind.CONFLICT;
  readonly code = "VACANCY_ALREADY_EXISTS";

  constructor(options?: DomainErrorOptions) {
    super("Vacancy already exists", options);
  }
}
