import type { z } from "zod";
import { defineIdSchema } from "@job-manager/utils";

export const UserIdSchema = defineIdSchema("UserId");

export type UserId = z.infer<typeof UserIdSchema>;
