import { z } from "zod";
import { JobDescriptionSchema, JobPositionSchema, JobUrlSchema } from "@job-manager/kernel";

export const CreateJobDtoSchema = z
  .object({
    url: JobUrlSchema,
    position: JobPositionSchema,
    description: JobDescriptionSchema,
  })
  .meta({
    id: "CreateJobDto",
  });

export type CreateJobDto = z.infer<typeof CreateJobDtoSchema>;
