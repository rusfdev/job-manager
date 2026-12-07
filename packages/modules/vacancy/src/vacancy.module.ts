import { Module } from "@nestjs/common";
import { CreateVacancyCommand } from "./commands/create-vacancy.command.js";
import { TransitionVacancyCommand } from "./commands/transition-vacancy.command.js";
import { VacancyRepository } from "./domain/vacancy.repository.js";
import { DrizzleVacancyRepository } from "./persistence/drizzle-vacancy.repository.js";
import { GetVacancyListQuery } from "./queries/get-vacancy-list.query.js";

@Module({
  providers: [
    CreateVacancyCommand,
    TransitionVacancyCommand,
    GetVacancyListQuery,
    {
      provide: VacancyRepository,
      useClass: DrizzleVacancyRepository,
    },
  ],
  exports: [CreateVacancyCommand, TransitionVacancyCommand, GetVacancyListQuery],
})
export class VacancyModule {}
