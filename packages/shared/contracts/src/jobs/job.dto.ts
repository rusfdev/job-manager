import { z } from "zod";
import { JobId, JobStatus } from "@job-manager/kernel";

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
