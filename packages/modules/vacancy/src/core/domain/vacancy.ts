import { generateId } from "@job-manager/lib/id";
import { err, ok, type Result } from "@job-manager/lib/result";
import { AggregateRoot, type AggregateRootProps } from "@job-manager/common";
import {
  type UserId,
  type VacancyId,
  type VacancyStatus,
  type VacancyTransition,
  Version,
} from "@job-manager/contract";
import { InvalidVacancyTransitionError } from "./errors/invalid-vacancy-transition-error.js";
import type { VacancyPost } from "./vacancy-post.js";
import {
  VACANCY_TRANSITION_RULES,
  type VacancyTransitionRule,
} from "./vacancy-transition-rules.js";

interface VacancyProps extends AggregateRootProps<VacancyId> {
  ownerId: UserId;
  post: VacancyPost;
  status: VacancyStatus;
}

export type CreateVacancyProps = Pick<VacancyProps, "ownerId" | "post">;

export type RestoreVacancyProps = VacancyProps;

export class Vacancy extends AggregateRoot<VacancyId> {
  readonly #ownerId: UserId;
  readonly #post: VacancyPost;
  #status: VacancyStatus;

  private constructor(props: VacancyProps) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#post = props.post;
    this.#status = props.status;
  }

  static create(props: CreateVacancyProps): Vacancy {
    return new Vacancy({
      ...props,
      id: generateId(),
      status: "new",
      version: Version.decode(0),
    });
  }

  static restore(props: RestoreVacancyProps): Vacancy {
    return new Vacancy(props);
  }

  get post(): VacancyPost {
    return this.#post;
  }

  get status(): VacancyStatus {
    return this.#status;
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  isOwnedBy(userId: UserId): boolean {
    return this.#ownerId === userId;
  }

  transition(transition: VacancyTransition): Result<void, InvalidVacancyTransitionError> {
    const { from, to }: VacancyTransitionRule = VACANCY_TRANSITION_RULES[transition];
    if (!from.includes(this.#status)) {
      return err(new InvalidVacancyTransitionError(transition, this.#status));
    }
    this.#status = to;
    return ok();
  }
}
