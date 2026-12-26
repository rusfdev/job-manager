import { toIsoDateTime } from "@job-manager/common";
import { Vacancy as VacancyResponse, Version } from "@job-manager/contract";
import type { InsertVacancy, SelectVacancy } from "@job-manager/database";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";

export function toVacancyResponse(row: SelectVacancy): VacancyResponse {
  return VacancyResponse.decode({
    id: row.id,
    url: row.url,
    status: row.status,
    position: row.position,
    description: row.description,
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}

export function toVacancyAggregate(row: SelectVacancy): Vacancy {
  return Vacancy.restore({
    id: row.id,
    ownerId: row.ownerId,
    post: VacancyPost.restore({
      url: row.url,
      position: row.position,
      description: row.description,
    }),
    status: row.status,
    version: row.version,
  });
}

export function toVacancyRow(vacancy: Vacancy): InsertVacancy {
  return {
    id: vacancy.id,
    ownerId: vacancy.ownerId,
    url: vacancy.post.url,
    position: vacancy.post.position,
    description: vacancy.post.description,
    status: vacancy.status,
    version: Version.decode(vacancy.version + 1),
  };
}
