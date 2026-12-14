import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { Command } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { JobId, JobTransition } from "@job-manager/contracts/jobs";
import type { InvalidJobTransitionError } from "../../domain/job/errors/invalid-job-transition.error.js";
import { JobRepository } from "../../domain/job/job.repository.js";
import { JobNotFoundError } from "../errors/job-not-found.error.js";

export type TransitionJobCommandParams = {
  actor: Actor;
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
    actor,
    jobId,
    transition,
  }: TransitionJobCommandParams): Promise<TransitionJobCommandResult> {
    const job = await this.jobRepository.findById(jobId);
    if (!job || !job.isOwnedBy(actor.id)) return err(new JobNotFoundError());

    const result = job.transition(transition);
    if (!result.isOk) return result;

    await this.jobRepository.save(job);

    return ok();
  }
}
