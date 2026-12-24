import { BaseError } from "@job-manager/common";
import type { VacancyId } from "@job-manager/contract";

export class VacancyNotFoundError extends BaseError {
  readonly code = "VACANCY_NOT_FOUND";

  constructor(
    readonly vacancyId: VacancyId,
    options?: ErrorOptions,
  ) {
    super(`Vacancy not found: ${vacancyId}`, options);
  }
}
