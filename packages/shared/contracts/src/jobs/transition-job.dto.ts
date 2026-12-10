import { z } from "zod";
import { JobTransitionSchema } from "@job-manager/kernel";

export const TransitionJobDtoSchema = z
  .object({
    transition: JobTransitionSchema,
  })
  .meta({
    id: "TransitionJobDto",
  });

export type TransitionJobDto = z.infer<typeof TransitionJobDtoSchema>;
