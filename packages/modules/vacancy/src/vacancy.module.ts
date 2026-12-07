import { Module } from "@nestjs/common";
import { CreateVacancyCommand } from "./commands/create-vacancy.command.js";
import { TransitionVacancyCommand } from "./commands/transition-vacancy.command.js";
import { VacancyRepository } from "./domain/vacancy.repository.js";
import { DrizzleVacancyRepository } from "./infrastructure/drizzle-vacancy.repository.js";
import { ListVacancyQuery } from "./queries/list-vacancy.query.js";

@Module({
  providers: [
    CreateVacancyCommand,
    TransitionVacancyCommand,
    ListVacancyQuery,
    { provide: VacancyRepository, useClass: DrizzleVacancyRepository },
  ],
  exports: [CreateVacancyCommand, TransitionVacancyCommand, ListVacancyQuery],
})
export class VacancyModule {}
