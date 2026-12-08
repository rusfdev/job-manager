import { z } from "zod";
import { JobId } from "../model/job-id.js";
import { JobStatus } from "../model/job-status.js";

export const JobDto = z
  .object({
    id: JobId,
    url: z.url(),
    status: JobStatus,
    position: z.string(),
    description: z.string(),
  })
  .meta({
    id: "JobDto",
  });

export type JobDto = z.infer<typeof JobDto>;
