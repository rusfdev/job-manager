import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { UserId, VacancyId } from "@job-manager/contract";
import { VacancyNotFoundError } from "../errors/vacancy-not-found-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";

export type DeleteVacancyCommand = {
  ownerId: UserId;
  vacancyId: VacancyId;
};

export type DeleteVacancyResult = Result<void, VacancyNotFoundError>;

@Injectable()
export class DeleteVacancyHandler implements CommandHandler<
  DeleteVacancyCommand,
  DeleteVacancyResult
> {
  constructor(private readonly vacancies: VacancyRepository) {}

  async execute({ ownerId, vacancyId }: DeleteVacancyCommand): Promise<DeleteVacancyResult> {
    const vacancy = await this.vacancies.findById(vacancyId);
    if (!vacancy || !vacancy.isOwnedBy(ownerId)) return err(new VacancyNotFoundError(vacancyId));

    await this.vacancies.delete(vacancy.id);

    return ok();
  }
}
