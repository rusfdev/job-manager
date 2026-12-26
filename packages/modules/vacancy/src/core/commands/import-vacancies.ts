import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { generateId } from "@job-manager/lib/id";
import type { CommandHandler } from "@job-manager/common";
import type {
  UserId,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { type Database, type InsertVacancy, vacancies } from "@job-manager/database";
import { sanitizeDescription } from "../domain/vacancy.js";

export type ImportVacancyPost = {
  url: VacancyUrl;
  position: VacancyPosition;
  description: VacancyDescription;
};

export type ImportVacanciesCommand = {
  ownerId: UserId;
  posts: readonly ImportVacancyPost[];
};

export type ImportVacanciesResult = {
  created: number;
  rejected: number;
};

@Injectable()
export class ImportVacanciesHandler implements CommandHandler<
  ImportVacanciesCommand,
  ImportVacanciesResult
> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ ownerId, posts }: ImportVacanciesCommand): Promise<ImportVacanciesResult> {
    const rows: InsertVacancy[] = [];

    for (const { url, position, description } of posts) {
      const sanitized = sanitizeDescription(description);
      if (sanitized.isOk) {
        rows.push({
          id: generateId(),
          ownerId,
          url,
          position,
          description: sanitized.value,
          status: "new",
        });
      }
    }

    const rejected = posts.length - rows.length;
    if (rows.length === 0) return { created: 0, rejected };

    const inserted = await this.db
      .insert(vacancies)
      .values(rows)
      .onConflictDoNothing({ target: [vacancies.ownerId, vacancies.url] })
      .returning({ id: vacancies.id });

    return { created: inserted.length, rejected };
  }
}
