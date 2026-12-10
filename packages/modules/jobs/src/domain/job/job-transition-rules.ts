import { JobStatus, JobTransition } from "@job-manager/kernel";

export type JobTransitionRule = {
  readonly from: readonly JobStatus[];
  readonly to: JobStatus;
};

export const JOB_TRANSITION_RULES = {
  [JobTransition.APPLY]: {
    from: [JobStatus.NEW, JobStatus.HIDDEN],
    to: JobStatus.APPLIED,
  },
  [JobTransition.HIDE]: {
    from: [JobStatus.NEW],
    to: JobStatus.HIDDEN,
  },
  [JobTransition.PASS_SCREENING]: {
    from: [JobStatus.APPLIED],
    to: JobStatus.SCREENING_PASSED,
  },
  [JobTransition.PASS_INTERVIEW]: {
    from: [JobStatus.APPLIED, JobStatus.SCREENING_PASSED],
    to: JobStatus.INTERVIEW_PASSED,
  },
  [JobTransition.MARK_REJECTED]: {
    from: [JobStatus.APPLIED, JobStatus.SCREENING_PASSED, JobStatus.INTERVIEW_PASSED],
    to: JobStatus.REJECTED,
  },
  [JobTransition.RECEIVE_OFFER]: {
    from: [JobStatus.INTERVIEW_PASSED],
    to: JobStatus.OFFER,
  },
  [JobTransition.ACCEPT_OFFER]: {
    from: [JobStatus.OFFER],
    to: JobStatus.ACCEPTED,
  },
  [JobTransition.DECLINE_OFFER]: {
    from: [JobStatus.OFFER],
    to: JobStatus.OFFER_DECLINED,
  },
  [JobTransition.REVOKE_OFFER]: {
    from: [JobStatus.OFFER],
    to: JobStatus.OFFER_REVOKED,
  },
} as const satisfies Record<JobTransition, JobTransitionRule>;
