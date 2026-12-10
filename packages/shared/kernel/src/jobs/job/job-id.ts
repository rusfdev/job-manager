import type { z } from "zod";
import { defineIdSchema } from "@job-manager/utils";

export const JobIdSchema = defineIdSchema("JobId");

export type JobId = z.infer<typeof JobIdSchema>;
