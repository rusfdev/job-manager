import { Injectable } from "@nestjs/common";
import type { CommandHandler } from "@job-manager/common";
import type {
  UserId,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";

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
  duplicates: number;
  rejected: number;
};

@Injectable()
export class ImportVacanciesHandler implements CommandHandler<
  ImportVacanciesCommand,
  ImportVacanciesResult
> {
  constructor(private readonly vacancies: VacancyRepository) {}

  async execute({ ownerId, posts }: ImportVacanciesCommand): Promise<ImportVacanciesResult> {
    const vacancies: Vacancy[] = [];

    for (const props of posts) {
      const post = VacancyPost.create(props);
      if (post.isOk) vacancies.push(Vacancy.create({ ownerId, post: post.value }));
    }

    const created = await this.vacancies.insertMany(vacancies);

    return {
      created,
      duplicates: vacancies.length - created,
      rejected: posts.length - vacancies.length,
    };
  }
}
