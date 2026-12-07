import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/common";
import {
  type Principal,
  CreateVacancyDto,
  TransitionVacancyDto,
  type VacancyCreatedDto,
  type VacancyDto,
  VacancyId,
} from "@job-manager/contracts";
import { CreateVacancyCommand } from "../commands/create-vacancy.command.js";
import { TransitionVacancyCommand } from "../commands/transition-vacancy.command.js";
import { GetVacancyListQuery } from "../queries/get-vacancy-list.query.js";

@Controller("vacancies")
export class VacancyController {
  constructor(
    private readonly createVacancyCommand: CreateVacancyCommand,
    private readonly transitionVacancyCommand: TransitionVacancyCommand,
    private readonly getVacancyListQuery: GetVacancyListQuery,
  ) {}

  @Get()
  list(@CurrentUser() principal: Principal): Promise<VacancyDto[]> {
    return this.getVacancyListQuery.execute({ ownerId: principal.id });
  }

  @Post()
  async create(
    @CurrentUser() principal: Principal,
    @Body({ schema: CreateVacancyDto }) { url, position, description }: CreateVacancyDto,
  ): Promise<VacancyCreatedDto> {
    const result = await this.createVacancyCommand.execute({
      ownerId: principal.id,
      url,
      position,
      description,
    });
    return { id: unwrap(result) };
  }

  @Post(":id/transitions")
  @HttpCode(HttpStatus.NO_CONTENT)
  async transition(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: VacancyId }) id: VacancyId,
    @Body({ schema: TransitionVacancyDto }) { transition }: TransitionVacancyDto,
  ): Promise<void> {
    const result = await this.transitionVacancyCommand.execute({
      ownerId: principal.id,
      vacancyId: id,
      transition,
    });
    unwrap(result);
  }
}
