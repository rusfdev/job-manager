import { z } from "zod";
import { FeedIdSchema } from "@job-manager/kernel";

export const FeedCreatedDtoSchema = z
  .object({
    id: FeedIdSchema,
  })
  .meta({
    id: "FeedCreatedDto",
  });

export type FeedCreatedDto = z.infer<typeof FeedCreatedDtoSchema>;
