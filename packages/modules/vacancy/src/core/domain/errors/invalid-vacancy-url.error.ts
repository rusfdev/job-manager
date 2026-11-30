import { DomainError, DomainErrorKind, type DomainErrorOptions } from "@job-manager/common";

export class InvalidVacancyUrlError extends DomainError {
  readonly kind = DomainErrorKind.VALIDATION;
  readonly code = "INVALID_VACANCY_URL";

  constructor(options?: DomainErrorOptions) {
    super("Vacancy URL must be an absolute https URL", options);
  }
}
