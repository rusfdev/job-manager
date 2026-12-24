import { BaseError } from "@job-manager/common";

export class InvalidVacancyPostError extends BaseError {
  readonly code = "INVALID_VACANCY_POST";

  constructor(options?: ErrorOptions) {
    super("Vacancy post is invalid", options);
  }
}
