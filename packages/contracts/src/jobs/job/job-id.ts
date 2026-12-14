import type { z } from "zod";
import { defineId } from "@job-manager/lib";

export const JobId = defineId("JobId");

export type JobId = z.infer<typeof JobId>;
