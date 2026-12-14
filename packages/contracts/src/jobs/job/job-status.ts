import { z } from "zod";

export const JobStatus = z
  .enum([
    "new",
    "hidden",
    "applied",
    "screening_passed",
    "interview_passed",
    "offer",
    "rejected",
    "accepted",
    "offer_declined",
    "offer_revoked",
  ])
  .meta({ id: "JobStatus" });

export type JobStatus = z.infer<typeof JobStatus>;
