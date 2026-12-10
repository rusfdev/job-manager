import { z } from "zod";
import { FeedId } from "@job-manager/kernel";

export const FeedCreatedDto = z
  .object({
    id: FeedId,
  })
  .meta({
    id: "FeedCreatedDto",
  });

export type FeedCreatedDto = z.infer<typeof FeedCreatedDto>;
