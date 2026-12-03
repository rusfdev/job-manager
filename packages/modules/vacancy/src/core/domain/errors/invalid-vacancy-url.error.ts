import { ValidationError } from "@job-manager/common";

export class InvalidVacancyUrlError extends ValidationError {
  readonly code = "INVALID_VACANCY_URL";

  constructor(options?: ErrorOptions) {
    super("Vacancy URL must be an absolute https URL", options);
  }
}
