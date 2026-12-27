import { randomInt } from "node:crypto";
import type { SetRequired } from "type-fest";
import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import {
  VacancyDescription,
  VacancyPosition,
  VacancyStatus,
  VacancyUrl,
} from "@job-manager/contract";
import {
  type Database,
  type InsertVacancy,
  type SelectVacancy,
  vacancies,
} from "@job-manager/database";
import { INITIAL_STATUS } from "../domain/vacancy.js";

function randomStatus(): VacancyStatus {
  const statuses = VacancyStatus.options.filter((status) => status !== INITIAL_STATUS);
  const status = statuses[randomInt(statuses.length)];
  assert(status);
  return status;
}

export async function seedVacancy(
  db: Database,
  vacancy: SetRequired<Partial<InsertVacancy>, "ownerId">,
): Promise<SelectVacancy> {
  const id = vacancy.id ?? generateId();
  const [row] = await db
    .insert(vacancies)
    .values({
      id,
      url: VacancyUrl.decode(`https://example.com/jobs/${id}`),
      position: VacancyPosition.decode(`Seeded position ${id}`),
      description: VacancyDescription.decode(`<p>Seeded description ${id}</p>`),
      status: randomStatus(),
      ...vacancy,
    })
    .returning();
  assert(row);
  return row;
}
