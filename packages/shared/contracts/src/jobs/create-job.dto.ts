import { z } from "zod";
import { JobUrlSchema } from "@job-manager/kernel";

export const CreateJobDtoSchema = z
  .object({
    url: JobUrlSchema,
    position: z.string().trim().nonempty(),
    description: z.string().trim().nonempty(),
  })
  .meta({
    id: "CreateJobDto",
  });

export type CreateJobDto = z.infer<typeof CreateJobDtoSchema>;
