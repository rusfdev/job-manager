import { z } from "zod";
import { JobIdSchema } from "@job-manager/kernel";

export const JobCreatedDtoSchema = z
  .object({
    id: JobIdSchema,
  })
  .meta({
    id: "JobCreatedDto",
  });

export type JobCreatedDto = z.infer<typeof JobCreatedDtoSchema>;
