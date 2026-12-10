import type { ValueOf } from "type-fest";
import { z } from "zod";

export const JobStatus = {
  NEW: "new",
  HIDDEN: "hidden",
  APPLIED: "applied",
  SCREENING_PASSED: "screening_passed",
  INTERVIEW_PASSED: "interview_passed",
  OFFER: "offer",
  REJECTED: "rejected",
  ACCEPTED: "accepted",
  OFFER_DECLINED: "offer_declined",
  OFFER_REVOKED: "offer_revoked",
} as const;

export type JobStatus = ValueOf<typeof JobStatus>;

export const JobStatusSchema = z.enum(JobStatus).meta({
  id: "JobStatus",
});
