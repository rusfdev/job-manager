import type { z } from "zod";
import { defineId } from "@job-manager/utils";

export const FeedId = defineId("FeedId");

export type FeedId = z.infer<typeof FeedId>;
