import { z } from "zod";

export const CreateJobDtoSchema = z
  .object({
    url: z.url(),
    position: z.string().trim().nonempty(),
    description: z.string().trim().nonempty(),
  })
  .meta({
    id: "CreateJobDto",
  });

export type CreateJobDto = z.infer<typeof CreateJobDtoSchema>;
