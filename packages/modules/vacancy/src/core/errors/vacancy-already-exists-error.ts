import { BaseError } from "@job-manager/common";
import type { VacancyUrl } from "@job-manager/contract";

export class VacancyAlreadyExistsError extends BaseError {
  readonly code = "VACANCY_ALREADY_EXISTS";

  constructor(
    readonly url: VacancyUrl,
    options?: ErrorOptions,
  ) {
    super(`Vacancy already exists: ${url}`, options);
  }
}
