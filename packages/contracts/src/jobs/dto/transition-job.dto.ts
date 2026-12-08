import { z } from "zod";
import { JobTransition } from "../model/job-transition.js";

export const TransitionJobDto = z
  .object({
    transition: JobTransition,
  })
  .meta({
    id: "TransitionJobDto",
  });

export type TransitionJobDto = z.infer<typeof TransitionJobDto>;
