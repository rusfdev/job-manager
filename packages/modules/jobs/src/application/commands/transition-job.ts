import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Actor } from "@job-manager/contracts";
import type { JobId, JobTransition } from "@job-manager/contracts/jobs";
import type { InvalidJobTransitionError } from "../../domain/errors/invalid-job-transition-error.js";
import { JobNotFoundError } from "../errors/job-not-found-error.js";
import { JOB_REPOSITORY, type JobRepository } from "../ports/job-repository.js";

export type TransitionJobCommand = {
  actor: Actor;
  jobId: JobId;
  transition: JobTransition;
};

export type TransitionJobResult = Result<void, JobNotFoundError | InvalidJobTransitionError>;

@Injectable()
export class TransitionJobHandler implements CommandHandler<
  TransitionJobCommand,
  TransitionJobResult
> {
  constructor(@Inject(JOB_REPOSITORY) private readonly jobRepository: JobRepository) {}

  async execute({ actor, jobId, transition }: TransitionJobCommand): Promise<TransitionJobResult> {
    const job = await this.jobRepository.findById(jobId);
    if (!job || !job.isOwnedBy(actor.id)) return err(new JobNotFoundError());

    const result = job.transition(transition);
    if (!result.isOk) return result;

    await this.jobRepository.save(job);

    return ok();
  }
}
