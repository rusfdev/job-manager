import { z } from "zod";
import { JobId } from "@job-manager/kernel";

export const JobCreatedDto = z
  .object({
    id: JobId,
  })
  .meta({
    id: "JobCreatedDto",
  });

export type JobCreatedDto = z.infer<typeof JobCreatedDto>;
