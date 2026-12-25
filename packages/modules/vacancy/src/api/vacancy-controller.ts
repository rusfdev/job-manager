import { Controller, UseFilters } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { Implement } from "@orpc/nest";
import { implement, ORPCError } from "@orpc/server";
import { assertNever } from "@job-manager/lib/assert";
import { OrpcExceptionFilter } from "@job-manager/common";
import { type Actor, contract, type Vacancy } from "@job-manager/contract";
import {
  CreateVacancyHandler,
  DeleteVacancyHandler,
  GetVacancyHandler,
  GetVacancyListHandler,
  type GetVacancyQuery,
  TransitionVacancyHandler,
} from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class VacancyController {
  constructor(
    private readonly createVacancy: CreateVacancyHandler,
    private readonly deleteVacancy: DeleteVacancyHandler,
    private readonly transitionVacancy: TransitionVacancyHandler,
    private readonly getVacancy: GetVacancyHandler,
    private readonly getVacancyList: GetVacancyListHandler,
  ) {}

  @Implement(contract.vacancy.list)
  list(@CurrentUser() actor: Actor) {
    return implement(contract.vacancy.list).handler(({ input }) =>
      this.getVacancyList.execute({ ...input, ownerId: actor.id }),
    );
  }

  @Implement(contract.vacancy.create)
  create(@CurrentUser() actor: Actor) {
    return implement(contract.vacancy.create).handler(async ({ input, errors }) => {
      const result = await this.createVacancy.execute({ ...input, ownerId: actor.id });

      if (!result.isOk) {
        switch (result.error.code) {
          case "VACANCY_ALREADY_EXISTS":
            throw errors.VACANCY_ALREADY_EXISTS();
          case "INVALID_VACANCY_POST":
            throw errors.INVALID_VACANCY_POST();
          default:
            assertNever(result.error);
        }
      }

      return this.findVacancy({ ownerId: actor.id, vacancyId: result.value });
    });
  }

  @Implement(contract.vacancy.delete)
  delete(@CurrentUser() actor: Actor) {
    return implement(contract.vacancy.delete).handler(async ({ input }) => {
      const result = await this.deleteVacancy.execute({ ownerId: actor.id, vacancyId: input.id });

      if (!result.isOk) {
        switch (result.error.code) {
          case "VACANCY_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          default:
            assertNever(result.error.code);
        }
      }
    });
  }

  @Implement(contract.vacancy.transition)
  transition(@CurrentUser() actor: Actor) {
    return implement(contract.vacancy.transition).handler(async ({ input, errors }) => {
      const query = { ownerId: actor.id, vacancyId: input.id };
      const result = await this.transitionVacancy.execute({
        ...query,
        transition: input.transition,
      });

      if (!result.isOk) {
        switch (result.error.code) {
          case "VACANCY_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          case "INVALID_VACANCY_TRANSITION":
            throw errors.INVALID_VACANCY_TRANSITION();
          default:
            assertNever(result.error);
        }
      }

      return this.findVacancy(query);
    });
  }

  private async findVacancy(query: GetVacancyQuery): Promise<Vacancy> {
    const result = await this.getVacancy.execute(query);

    if (!result.isOk) {
      switch (result.error.code) {
        case "VACANCY_NOT_FOUND":
          throw new ORPCError("NOT_FOUND");
        default:
          assertNever(result.error.code);
      }
    }

    return result.value;
  }
}
