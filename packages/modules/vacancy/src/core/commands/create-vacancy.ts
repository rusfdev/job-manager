import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib/result";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type {
  UserId,
  VacancyDescription,
  VacancyId,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import type { InvalidVacancyPostError } from "../domain/errors/invalid-vacancy-post-error.js";
import { VacancyPost } from "../domain/vacancy-post.js";
import { Vacancy } from "../domain/vacancy.js";
import { VacancyAlreadyExistsError } from "../errors/vacancy-already-exists-error.js";
import { VacancyRepository } from "../repositories/vacancy-repository.js";

export type CreateVacancyCommand = {
  ownerId: UserId;
  url: VacancyUrl;
  position: VacancyPosition;
  description: VacancyDescription;
};

export type CreateVacancyResult = Result<
  VacancyId,
  InvalidVacancyPostError | VacancyAlreadyExistsError
>;

@Injectable()
export class CreateVacancyHandler implements CommandHandler<
  CreateVacancyCommand,
  CreateVacancyResult
> {
  constructor(private readonly vacancies: VacancyRepository) {}

  async execute(cmd: CreateVacancyCommand): Promise<CreateVacancyResult> {
    const exists = await this.vacancies.existsByOwnerAndUrl(cmd.ownerId, cmd.url);
    if (exists) return err(new VacancyAlreadyExistsError(cmd.url));

    const post = VacancyPost.create({
      url: cmd.url,
      position: cmd.position,
      description: cmd.description,
    });

    if (!post.isOk) return post;

    const vacancy = Vacancy.create({
      ownerId: cmd.ownerId,
      post: post.value,
    });

    try {
      await this.vacancies.save(vacancy);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new VacancyAlreadyExistsError(cmd.url));
      }
      throw e;
    }

    return ok(vacancy.id);
  }
}
