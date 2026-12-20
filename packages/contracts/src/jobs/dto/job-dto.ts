import { z } from "zod";
import { JobId } from "../job/job-id.js";
import { JobStatus } from "../job/job-status.js";
import { JobUrl } from "../job/job-url.js";

export const JobDto = z
  .object({
    id: JobId,
    url: JobUrl,
    status: JobStatus,
    position: z.string(),
    description: z.string(),
  })
  .meta({
    id: "JobDto",
  });

export type JobDto = z.infer<typeof JobDto>;
