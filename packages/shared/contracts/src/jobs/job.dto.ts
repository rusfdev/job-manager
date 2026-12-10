import { z } from "zod";
import { JobIdSchema, JobStatusSchema } from "@job-manager/kernel";

export const JobDtoSchema = z
  .object({
    id: JobIdSchema,
    url: z.url(),
    status: JobStatusSchema,
    position: z.string(),
    description: z.string(),
  })
  .meta({
    id: "JobDto",
  });

export type JobDto = z.infer<typeof JobDtoSchema>;
