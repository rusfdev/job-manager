import type { SetRequired } from "type-fest";
import { assert } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import {
  type Database,
  type InsertVacancy,
  type SelectVacancy,
  vacancies,
} from "@job-manager/database";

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
      position: VacancyPosition.decode("Seeded position"),
      description: VacancyDescription.decode("<p>Seeded description</p>"),
      status: "new",
      ...vacancy,
    })
    .returning();
  assert(row);
  return row;
}
