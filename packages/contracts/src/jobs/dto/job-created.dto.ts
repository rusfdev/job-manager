import { z } from "zod";
import { JobId } from "../model/job-id.js";

export const JobCreatedDto = z
  .object({
    id: JobId,
  })
  .meta({
    id: "JobCreatedDto",
  });

export type JobCreatedDto = z.infer<typeof JobCreatedDto>;
