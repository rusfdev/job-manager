import { z } from "zod";
import { JobDescription } from "../job/job-description.js";
import { JobPosition } from "../job/job-position.js";
import { JobUrl } from "../job/job-url.js";

export const CreateJobDto = z
  .object({
    url: JobUrl,
    position: JobPosition,
    description: JobDescription,
  })
  .meta({
    id: "CreateJobDto",
  });

export type CreateJobDto = z.infer<typeof CreateJobDto>;
