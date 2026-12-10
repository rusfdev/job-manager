import type { z } from "zod";
import { defineId } from "@job-manager/utils";

export const UserId = defineId("UserId");

export type UserId = z.infer<typeof UserId>;
