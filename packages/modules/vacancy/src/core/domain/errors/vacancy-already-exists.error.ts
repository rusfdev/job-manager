import { ConflictError } from "@job-manager/common";

export class VacancyAlreadyExistsError extends ConflictError {
  readonly code = "VACANCY_ALREADY_EXISTS";

  constructor(options?: ErrorOptions) {
    super("Vacancy already exists", options);
  }
}
