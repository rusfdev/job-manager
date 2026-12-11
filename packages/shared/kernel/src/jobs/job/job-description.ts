import { z } from "zod";

export const JOB_DESCRIPTION_MIN_LENGTH = 10;
export const JOB_DESCRIPTION_MAX_LENGTH = 10_000;

export const JobDescriptionSchema = z
  .string()
  .trim()
  .min(JOB_DESCRIPTION_MIN_LENGTH)
  .max(JOB_DESCRIPTION_MAX_LENGTH)
  .brand("JobDescription")
  .meta({ id: "JobDescription" });

export type JobDescription = z.infer<typeof JobDescriptionSchema>;
