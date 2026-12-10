import { z } from "zod";

export const JobsImportedDto = z
  .object({
    created: z.int().nonnegative(),
    skipped: z.int().nonnegative(),
  })
  .meta({
    id: "JobsImportedDto",
  });

export type JobsImportedDto = z.infer<typeof JobsImportedDto>;
