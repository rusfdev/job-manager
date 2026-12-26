import { Module } from "@nestjs/common";
import { CreateVacancyHandler } from "./commands/create-vacancy.js";
import { DeleteVacancyHandler } from "./commands/delete-vacancy.js";
import { ImportVacanciesHandler } from "./commands/import-vacancies.js";
import { TransitionVacancyHandler } from "./commands/transition-vacancy.js";
import { UpdateVacancyHandler } from "./commands/update-vacancy.js";
import { GetVacancyListHandler } from "./queries/get-vacancy-list.js";
import { GetVacancyHandler } from "./queries/get-vacancy.js";

export { CreateVacancyHandler } from "./commands/create-vacancy.js";
export { DeleteVacancyHandler } from "./commands/delete-vacancy.js";
export {
  type ImportVacanciesCommand,
  ImportVacanciesHandler,
  type ImportVacanciesResult,
} from "./commands/import-vacancies.js";
export { TransitionVacancyHandler } from "./commands/transition-vacancy.js";
export { UpdateVacancyHandler } from "./commands/update-vacancy.js";
export { GetVacancyListHandler } from "./queries/get-vacancy-list.js";
export { GetVacancyHandler, type GetVacancyQuery } from "./queries/get-vacancy.js";

const COMMANDS = [
  CreateVacancyHandler,
  UpdateVacancyHandler,
  DeleteVacancyHandler,
  TransitionVacancyHandler,
  ImportVacanciesHandler,
];

const QUERIES = [GetVacancyHandler, GetVacancyListHandler];

@Module({
  providers: [...COMMANDS, ...QUERIES],
  exports: [...COMMANDS, ...QUERIES],
})
export class VacancyCoreModule {}
