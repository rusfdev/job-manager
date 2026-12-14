import { z } from "zod";

export const JobTransition = z
  .enum([
    "apply",
    "hide",
    "pass_screening",
    "pass_interview",
    "mark_rejected",
    "receive_offer",
    "accept_offer",
    "decline_offer",
    "revoke_offer",
  ])
  .meta({ id: "JobTransition" });

export type JobTransition = z.infer<typeof JobTransition>;
