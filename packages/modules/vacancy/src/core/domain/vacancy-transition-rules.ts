import type { VacancyStatus, VacancyTransition } from "@job-manager/contract";

export type VacancyTransitionRule = {
  readonly from: readonly VacancyStatus[];
  readonly to: VacancyStatus;
};

export const VACANCY_TRANSITION_RULES = {
  apply: {
    from: ["new", "hidden"],
    to: "applied",
  },
  hide: {
    from: ["new"],
    to: "hidden",
  },
  pass_screening: {
    from: ["applied"],
    to: "screening_passed",
  },
  pass_interview: {
    from: ["applied", "screening_passed"],
    to: "interview_passed",
  },
  mark_rejected: {
    from: ["applied", "screening_passed", "interview_passed"],
    to: "rejected",
  },
  receive_offer: {
    from: ["interview_passed"],
    to: "offer",
  },
  accept_offer: {
    from: ["offer"],
    to: "accepted",
  },
  decline_offer: {
    from: ["offer"],
    to: "offer_declined",
  },
  revoke_offer: {
    from: ["offer"],
    to: "offer_revoked",
  },
} as const satisfies Record<VacancyTransition, VacancyTransitionRule>;
