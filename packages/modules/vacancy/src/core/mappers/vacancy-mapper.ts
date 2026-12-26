import { toIsoDateTime } from "@job-manager/lib/time";
import { Vacancy } from "@job-manager/contract";
import type { SelectVacancy } from "@job-manager/database";

export function toVacancy(row: SelectVacancy): Vacancy {
  return Vacancy.decode({
    id: row.id,
    url: row.url,
    status: row.status,
    position: row.position,
    description: row.description,
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}
