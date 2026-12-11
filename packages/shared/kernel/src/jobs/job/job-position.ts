import { z } from "zod";

export const JOB_POSITION_MIN_LENGTH = 2;
export const JOB_POSITION_MAX_LENGTH = 200;

export const JobPositionSchema = z
  .string()
  .trim()
  .min(JOB_POSITION_MIN_LENGTH)
  .max(JOB_POSITION_MAX_LENGTH)
  .brand("JobPosition")
  .meta({ id: "JobPosition" });

export type JobPosition = z.infer<typeof JobPositionSchema>;
