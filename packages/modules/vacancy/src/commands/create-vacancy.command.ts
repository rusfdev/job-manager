import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result, UniqueConstraintError } from "@job-manager/common";
import type { UserId, VacancyId } from "@job-manager/contracts";
import type { InvalidVacancyUrlError } from "../domain/errors/invalid-vacancy-url.error.js";
import { VacancyAlreadyExistsError } from "../domain/errors/vacancy-already-exists.error.js";
import { VacancyUrl } from "../domain/vacancy-url.js";
import { Vacancy } from "../domain/vacancy.aggregate.js";
import { VacancyRepository } from "../domain/vacancy.repository.js";

export type CreateVacancyCommandParams = {
  ownerId: UserId;
  url: string;
  position: string;
  description: string;
};

export type CreateVacancyCommandResult = Result<
  VacancyId,
  InvalidVacancyUrlError | VacancyAlreadyExistsError
>;

@Injectable()
export class CreateVacancyCommand implements Command<
  CreateVacancyCommandParams,
  CreateVacancyCommandResult
> {
  constructor(private readonly vacancyRepository: VacancyRepository) {}

  async execute(params: CreateVacancyCommandParams): Promise<CreateVacancyCommandResult> {
    const vacancyUrl = VacancyUrl.create(params.url);
    if (!vacancyUrl.isOk) return err(vacancyUrl.error);

    const vacancy = Vacancy.create({
      ownerId: params.ownerId,
      url: vacancyUrl.value,
      position: params.position,
      description: params.description,
    });

    try {
      await this.vacancyRepository.save(vacancy);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new VacancyAlreadyExistsError());
      }
      throw e;
    }

    return ok(vacancy.id);
  }
}
