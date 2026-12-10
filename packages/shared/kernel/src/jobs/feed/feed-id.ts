import type { z } from "zod";
import { defineIdSchema } from "@job-manager/utils";

export const FeedIdSchema = defineIdSchema("FeedId");

export type FeedId = z.infer<typeof FeedIdSchema>;
