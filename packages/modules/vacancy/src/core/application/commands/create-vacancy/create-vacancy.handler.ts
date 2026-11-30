import { CommandHandler, type ICommandHandler } from "@nestjs/cqrs";
import { err, ok, UniqueConstraintError } from "@job-manager/common";
import { VacancyAlreadyExistsError } from "../../../domain/errors/vacancy-already-exists.error.js";
import { VacancyUrl } from "../../../domain/vacancy-url.js";
import { Vacancy } from "../../../domain/vacancy.aggregate.js";
import { VacancyRepository } from "../../../domain/vacancy.repository.js";
import { CreateVacancyCommand } from "./create-vacancy.command.js";

@CommandHandler(CreateVacancyCommand)
export class CreateVacancyHandler implements ICommandHandler<CreateVacancyCommand> {
  constructor(private readonly vacancyRepo: VacancyRepository) {}

  async execute(cmd: CreateVacancyCommand) {
    const url = VacancyUrl.create(cmd.url);
    if (!url.isOk) return err(url.error);

    const vacancy = Vacancy.create({
      ownerId: cmd.ownerId,
      url: url.value,
      position: cmd.position,
      description: cmd.description,
    });

    try {
      await this.vacancyRepo.save(vacancy);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new VacancyAlreadyExistsError());
      }
      throw e;
    }

    return ok(vacancy.id);
  }
}
