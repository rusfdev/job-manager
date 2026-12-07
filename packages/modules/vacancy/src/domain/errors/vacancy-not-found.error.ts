import { NotFoundError } from "@job-manager/common";

export class VacancyNotFoundError extends NotFoundError {
  readonly code = "VACANCY_NOT_FOUND";

  constructor(options?: ErrorOptions) {
    super("Vacancy not found", options);
  }
}
