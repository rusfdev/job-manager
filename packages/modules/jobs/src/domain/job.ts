import { generateId, type Result, ok, err } from "@job-manager/lib";
import { AggregateRoot, type AggregateRootProps, AggregateVersion } from "@job-manager/common";
import type { JobId, JobStatus, JobTransition } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { InvalidJobTransitionError } from "./errors/invalid-job-transition-error.js";
import type { JobPost } from "./job-post.js";
import { JOB_TRANSITION_RULES, type JobTransitionRule } from "./job-transition-rules.js";

interface JobProps extends AggregateRootProps<JobId> {
  ownerId: UserId;
  post: JobPost;
  status: JobStatus;
}

export type CreateJobProps = Pick<JobProps, "ownerId" | "post">;

export type RestoreJobProps = JobProps;

export class Job extends AggregateRoot<JobId> {
  readonly #ownerId: UserId;
  readonly #post: JobPost;
  #status: JobStatus;

  private constructor(props: JobProps) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#post = props.post;
    this.#status = props.status;
  }

  static create(props: CreateJobProps): Job {
    return new Job({
      ...props,
      id: generateId(),
      status: "new",
      version: AggregateVersion.decode(0),
    });
  }

  static restore(props: RestoreJobProps): Job {
    return new Job(props);
  }

  get post(): JobPost {
    return this.#post;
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
