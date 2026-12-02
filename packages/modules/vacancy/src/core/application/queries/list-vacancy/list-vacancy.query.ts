import { Query } from "@nestjs/cqrs";
import type { UserId, VacancyDto } from "@job-manager/contracts";

export class ListVacancyQuery extends Query<VacancyDto[]> {
  constructor(readonly ownerId: UserId) {
    super();
  }
}
