import { Query } from "@nestjs/cqrs";
import type { UserId } from "@job-manager/contracts/auth";
import type { VacancyDto } from "@job-manager/contracts/vacancy";

export class ListVacancyQuery extends Query<VacancyDto[]> {
  constructor(readonly ownerId: UserId) {
    super();
  }
}
