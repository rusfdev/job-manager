import { Injectable } from "@nestjs/common";
import { err, ok, type Command, type Result } from "@job-manager/common";
import type { UserId, JobId, JobTransition } from "@job-manager/contracts";
import type { InvalidJobTransitionError } from "../../domain/errors/invalid-job-transition.error.js";
import { JobNotFoundError } from "../../domain/errors/job-not-found.error.js";
import { JobRepository } from "../../domain/job.repository.js";

export type TransitionJobCommandParams = {
  ownerId: UserId;
  jobId: JobId;
  transition: JobTransition;
};

export type TransitionJobCommandResult = Result<void, JobNotFoundError | InvalidJobTransitionError>;

@Injectable()
export class TransitionJobCommand implements Command<
  TransitionJobCommandParams,
  TransitionJobCommandResult
> {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute({
    ownerId,
    jobId,
    transition,
  }: TransitionJobCommandParams): Promise<TransitionJobCommandResult> {
    const job = await this.jobRepository.findById(jobId);

    if (!job || !job.isOwnedBy(ownerId)) {
      return err(new JobNotFoundError());
    }

    const result = job.transition(transition);
    if (!result.isOk) return err(result.error);

    await this.jobRepository.save(job);

    return ok();
  }
}
