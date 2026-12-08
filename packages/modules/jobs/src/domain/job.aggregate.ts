import {
  type Result,
  AggregateRoot,
  type AggregateRootProps,
  ok,
  err,
  generateId,
} from "@job-manager/common";
import { type UserId, JobStatus, type JobId, type JobTransition } from "@job-manager/contracts";
import { InvalidJobTransitionError } from "./errors/invalid-job-transition.error.js";
import { JOB_TRANSITION_RULES, type JobTransitionRule } from "./job-transition-rules.js";
import type { JobUrl } from "./job-url.js";

interface JobProps extends AggregateRootProps<JobId> {
  ownerId: UserId;
  url: JobUrl;
  position: string;
  description: string;
  status: JobStatus;
}

export type CreateJobProps = Pick<JobProps, "ownerId" | "url" | "position" | "description">;

export type RestoreJobProps = JobProps;

export class Job extends AggregateRoot<JobId> {
  readonly #ownerId: UserId;
  readonly #url: JobUrl;
  readonly #position: string;
  readonly #description: string;
  #status: JobStatus;

  private constructor(props: JobProps) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#url = props.url;
    this.#position = props.position;
    this.#description = props.description;
    this.#status = props.status;
  }

  static create(props: CreateJobProps): Job {
    return new Job({
      ...props,
      id: generateId(),
      status: JobStatus.enum.NEW,
      version: 0,
    });
  }

  static restore(props: RestoreJobProps): Job {
    return new Job(props);
  }

  get url(): JobUrl {
    return this.#url;
  }

  get position(): string {
    return this.#position;
  }

  get description(): string {
    return this.#description;
  }

  get status(): JobStatus {
    return this.#status;
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  isOwnedBy(userId: UserId): boolean {
    return this.#ownerId === userId;
  }

  transition(transition: JobTransition): Result<void, InvalidJobTransitionError> {
    const { from, to }: JobTransitionRule = JOB_TRANSITION_RULES[transition];
    if (!from.includes(this.#status)) {
      return err(new InvalidJobTransitionError(transition, this.#status));
    }
    this.#status = to;
    return ok();
  }
}
