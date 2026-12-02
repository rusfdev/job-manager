import { Command } from "@nestjs/cqrs";
import type { Result } from "@job-manager/common";
import type { UserId, VacancyId } from "@job-manager/contracts";
import type { InvalidVacancyUrlError } from "../../../domain/errors/invalid-vacancy-url.error.js";
import type { VacancyAlreadyExistsError } from "../../../domain/errors/vacancy-already-exists.error.js";

export class CreateVacancyCommand extends Command<
  Result<VacancyId, InvalidVacancyUrlError | VacancyAlreadyExistsError>
> {
  constructor(
    readonly ownerId: UserId,
    readonly url: string,
    readonly position: string,
    readonly description: string,
  ) {
    super();
  }
}
