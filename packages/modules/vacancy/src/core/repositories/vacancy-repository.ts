import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
import type { UserId, VacancyId, VacancyUrl } from "@job-manager/contract";
import { type Database, vacancies, isUniqueConstraintError } from "@job-manager/database";
import type { Vacancy } from "../domain/vacancy.js";
import { toVacancyAggregate, toVacancyRow } from "../mappers/vacancy-mapper.js";

@Injectable()
export class VacancyRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: VacancyId): Promise<Vacancy | null> {
    const [row] = await this.db.select().from(vacancies).where(eq(vacancies.id, id));
    return row ? toVacancyAggregate(row) : null;
  }

  async existsByOwnerAndUrl(ownerId: UserId, url: VacancyUrl): Promise<boolean> {
    const [row] = await this.db
      .select()
      .from(vacancies)
      .where(and(eq(vacancies.ownerId, ownerId), eq(vacancies.url, url)));
    return row !== undefined;
  }

  async insertMany(newVacancies: readonly Vacancy[]): Promise<number> {
    if (newVacancies.length === 0) return 0;

    const inserted = await this.db
      .insert(vacancies)
      .values(newVacancies.map((vacancy) => toVacancyRow(vacancy)))
      .onConflictDoNothing({ target: [vacancies.ownerId, vacancies.url] })
      .returning({ id: vacancies.id });

    return inserted.length;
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

  async delete(id: VacancyId): Promise<void> {
    await this.db.delete(vacancies).where(eq(vacancies.id, id));
  }

  private async insert(vacancy: Vacancy): Promise<void> {
    await this.db.insert(vacancies).values(toVacancyRow(vacancy));
  }

  private async update(vacancy: Vacancy): Promise<void> {
    const [updated] = await this.db
      .update(vacancies)
      .set(toVacancyRow(vacancy))
      .where(and(eq(vacancies.id, vacancy.id), eq(vacancies.version, vacancy.version)))
      .returning({ version: vacancies.version });

    if (!updated) {
      throw new OptimisticConcurrencyError(vacancy.id);
    }
  }
}
