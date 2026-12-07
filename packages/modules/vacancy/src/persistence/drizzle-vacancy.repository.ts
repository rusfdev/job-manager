import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError, unwrap } from "@job-manager/common";
import type { VacancyId } from "@job-manager/contracts";
import {
  type Database,
  type SelectVacancy,
  vacancies,
  isUniqueConstraintError,
} from "@job-manager/database";
import { VacancyUrl } from "../domain/vacancy-url.js";
import { Vacancy } from "../domain/vacancy.aggregate.js";
import { VacancyRepository } from "../domain/vacancy.repository.js";

@Injectable()
export class DrizzleVacancyRepository implements VacancyRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: VacancyId): Promise<Vacancy | null> {
    const [row] = await this.db.select().from(vacancies).where(eq(vacancies.id, id));
    return row ? this.toDomain(row) : null;
  }

  async save(vacancy: Vacancy): Promise<void> {
    try {
      if (vacancy.isNew) {
        await this.insert(vacancy);
      } else {
        await this.update(vacancy);
      }
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new UniqueConstraintError({ cause: error });
      }
      throw error;
    }
  }

  private async insert(vacancy: Vacancy): Promise<void> {
    await this.db.insert(vacancies).values({
      id: vacancy.id,
      ownerId: vacancy.ownerId,
      url: vacancy.url.value,
      position: vacancy.position,
      description: vacancy.description,
      status: vacancy.status,
      version: 1,
    });
  }

  private async update(vacancy: Vacancy): Promise<void> {
    const [updated] = await this.db
      .update(vacancies)
      .set({
        url: vacancy.url.value,
        position: vacancy.position,
        description: vacancy.description,
        status: vacancy.status,
        version: vacancy.version + 1,
      })
      .where(and(eq(vacancies.id, vacancy.id), eq(vacancies.version, vacancy.version)))
      .returning({ version: vacancies.version });

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toDomain(row: SelectVacancy): Vacancy {
    return Vacancy.restore({
      id: row.id,
      ownerId: row.ownerId,
      url: unwrap(VacancyUrl.create(row.url)),
      position: row.position,
      description: row.description,
      status: row.status,
      version: row.version,
    });
  }
}
