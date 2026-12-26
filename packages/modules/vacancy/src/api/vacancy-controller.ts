import { Controller, UseFilters } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { Implement } from "@orpc/nest";
import { implement, ORPCError } from "@orpc/server";
import { assertNever } from "@job-manager/lib/assert";
import { OrpcExceptionFilter } from "@job-manager/common";
import { type Actor, contract } from "@job-manager/contract";
import {
  CreateVacancyHandler,
  DeleteVacancyHandler,
  GetVacancyListHandler,
  TransitionVacancyHandler,
  UpdateVacancyHandler,
} from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class VacancyController {
  constructor(
    private readonly createVacancy: CreateVacancyHandler,
    private readonly updateVacancy: UpdateVacancyHandler,
    private readonly deleteVacancy: DeleteVacancyHandler,
    private readonly transitionVacancy: TransitionVacancyHandler,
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
          case "INVALID_VACANCY_DESCRIPTION":
            throw errors.INVALID_VACANCY_DESCRIPTION();
          default:
            assertNever(result.error);
        }
      }

      return result.value;
    });
  }

  @Implement(contract.vacancy.update)
  update(@CurrentUser() actor: Actor) {
    return implement(contract.vacancy.update).handler(async ({ input, errors }) => {
      const result = await this.updateVacancy.execute({
        ownerId: actor.id,
        vacancyId: input.id,
        position: input.position,
        description: input.description,
      });
      if (!result.isOk) {
        switch (result.error.code) {
          case "VACANCY_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          case "INVALID_VACANCY_DESCRIPTION":
            throw errors.INVALID_VACANCY_DESCRIPTION();
          default:
            assertNever(result.error);
        }
      }
      return result.value;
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
      const result = await this.transitionVacancy.execute({
        ownerId: actor.id,
        vacancyId: input.id,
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

      return result.value;
    });
  }
}
