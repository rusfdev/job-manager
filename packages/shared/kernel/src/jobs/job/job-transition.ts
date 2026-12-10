import type { ValueOf } from "type-fest";
import { z } from "zod";

export const JobTransition = {
  APPLY: "apply",
  HIDE: "hide",
  PASS_SCREENING: "pass_screening",
  PASS_INTERVIEW: "pass_interview",
  MARK_REJECTED: "mark_rejected",
  RECEIVE_OFFER: "receive_offer",
  ACCEPT_OFFER: "accept_offer",
  DECLINE_OFFER: "decline_offer",
  REVOKE_OFFER: "revoke_offer",
} as const;

export type JobTransition = ValueOf<typeof JobTransition>;

export const JobTransitionSchema = z.enum(JobTransition).meta({
  id: "JobTransition",
});
